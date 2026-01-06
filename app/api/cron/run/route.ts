
import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import PostHistory from '@/models/PostHistory';
import { generateContent } from '@/lib/gemini';
import { postToTwitter } from '@/lib/twitter';
import { postToLinkedIn } from '@/lib/linkedin';
import { getTaskForTime } from '@/lib/scheduler';

export const maxDuration = 60; // Allow up to 60 seconds (max for Hobby/Pro)
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  // 1. Security Check
  const { searchParams } = new URL(req.url);
  const key = searchParams.get('key');
  if (key !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // 2. Connect DB
  await dbConnect();

  // 3. Check Schedule
  const now = new Date();
  const task = getTaskForTime(now);

  if (!task) {
    return NextResponse.json({ message: 'No task scheduled for this time' }, { status: 200 });
  }

  console.log(`Matched Task: ${task.pillar} on ${task.platform}`);

  // 4. Prevent Duplicates (Check if we posted this pillar+platform in the last 45 mins)
  const fortyFiveMinsAgo = new Date(now.getTime() - 45 * 60 * 1000);
  const recentPost = await PostHistory.findOne({
    pillar: task.pillar,
    platform: task.platform === 'both' ? { $in: ['twitter', 'linkedin'] } : task.platform,
    timestamp: { $gte: fortyFiveMinsAgo }
  });

  if (recentPost) {
    console.log("Skipping task, already posted recently.");
    return NextResponse.json({ message: 'Skipping, already posted recently' }, { status: 200 });
  }

  // 5. Generate & Post
  let twitterResult = null;
  let linkedinResult = null;
  const results = [];

  try {

    if (task.platform === 'twitter' || task.platform === 'both') {
      // Deduplication Context for Twitter
      const recentPosts = await PostHistory.find({ platform: 'twitter' }).sort({ timestamp: -1 }).limit(5).select('content pillar').lean();
      const context = recentPosts.map(p => `[${p.pillar}]: ${p.content}`).join('\n');
      
      const content = await generateContent(task.pillar, 'twitter', context);
      
      if (content) {
        // Generate Image (optional)
        let mediaId = undefined;
        // Logic: Skip images for 'questions' on Twitter to make it feel more native/text-based
        // But generate images for other pillars or strictly if user wants mixed media
        const shouldGenerateImage = (task.pillar as string) !== 'questions';

        if (shouldGenerateImage) {
            try {
                const { generateImagePrompt } = await import('@/lib/gemini');
                const { generateImage } = await import('@/lib/images');
                const { uploadMedia } = await import('@/lib/twitter');
                
                const imagePrompt = await generateImagePrompt(content);
                if (imagePrompt) {
                    const imageBuffer = await generateImage(imagePrompt);
                    if (imageBuffer) {
                        const uploadedId = await uploadMedia(imageBuffer);
                        if (uploadedId) mediaId = uploadedId;
                    }
                }
            } catch (e) { console.error("Twitter Image Gen Failed", e); }
        }

        twitterResult = await postToTwitter(content, mediaId);
        if (twitterResult) {
            await PostHistory.create({ pillar: task.pillar, content, platform: 'twitter' });
            results.push(`Posted to Twitter ${mediaId ? '(with Image)' : ''}`);
        }
      }
    }

    if (task.platform === 'linkedin' || task.platform === 'both') {
       // Deduplication Context for LinkedIn
       const recentPosts = await PostHistory.find({ platform: 'linkedin' }).sort({ timestamp: -1 }).limit(5).select('content pillar').lean();
       const context = recentPosts.map(p => `[${p.pillar}]: ${p.content}`).join('\n');

       
       const content = await generateContent(task.pillar, 'linkedin', context);
      if (content) {
        // Generate Image (optional)
        let assetUrn = undefined;
        try {
            const { generateImagePrompt } = await import('@/lib/gemini');
            const { generateImage } = await import('@/lib/images');
            const { uploadLinkedInImage } = await import('@/lib/linkedin');
            
            const imagePrompt = await generateImagePrompt(content);
            if (imagePrompt) {
                const imageBuffer = await generateImage(imagePrompt);
                if (imageBuffer) {
                    const uploadedUrn = await uploadLinkedInImage(imageBuffer);
                    if (uploadedUrn) assetUrn = uploadedUrn;
                }
            }
        } catch (e) { console.error("LinkedIn Image Gen Failed", e); }

        linkedinResult = await postToLinkedIn(content, assetUrn);
         if (linkedinResult) {
            await PostHistory.create({ pillar: task.pillar, content, platform: 'linkedin' });
            results.push(`Posted to LinkedIn ${assetUrn ? '(with Image)' : ''}`);
        }
      }
    }

    return NextResponse.json({ 
        success: true, 
        task: `${task.pillar} on ${task.platform}`, 
        results 
    });

  } catch (error) {
    console.error("Cron execution failed:", error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
