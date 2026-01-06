
import { NextRequest, NextResponse } from 'next/server';
import { generateContent, Pillar, Platform } from '@/lib/gemini';
import { postToTwitter } from '@/lib/twitter';
import { postToLinkedIn } from '@/lib/linkedin';
import dbConnect from '@/lib/db';
import PostHistory from '@/models/PostHistory';

export const maxDuration = 60; // Allow up to 60 seconds

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const pillar = searchParams.get('pillar') as Pillar;
  const platform = searchParams.get('platform') as Platform;
  const key = searchParams.get('key');

  if (key !== process.env.CRON_SECRET) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!pillar || !platform) {
    return NextResponse.json({ error: "Missing pillar or platform" }, { status: 400 });
  }

  await dbConnect();

  try {
    // Fetch last 5 posts for context
    const recentPosts = await PostHistory.find({ platform })
      .sort({ timestamp: -1 })
      .limit(5)
      .select('content pillar')
      .lean();

    const recentContext = recentPosts.map(p => `[${p.pillar}]: ${p.content}`).join('\n');
    console.log("Injecting Context:", recentContext.substring(0, 100) + "...");

    // 1. Generate Text Content
    const content = await generateContent(pillar, platform, recentContext);
    
    if (!content) {
        return NextResponse.json({ error: "Failed to generate content" }, { status: 500 });
    }

    // 2. Generate Image (Conditional)
    let imageBuffer: ArrayBuffer | null = null;
    
    // Logic: Always attempt image for LinkedIn. 
    // On Twitter, skip images for 'questions'.
    const shouldGenerateImage = platform === 'linkedin' || pillar !== 'questions';

    if (shouldGenerateImage) {
        try {
            const { generateImagePrompt } = await import('@/lib/gemini');
            const { generateImage } = await import('@/lib/images');
            
            const imagePrompt = await generateImagePrompt(content);
            if (imagePrompt) {
                console.log(`Generating image for prompt: "${imagePrompt}"`);
                imageBuffer = await generateImage(imagePrompt);
            }
        } catch (e) {
            console.error("Image generation failed, proceeding with text only", e);
        }
    }

    let result;
    let successMsg = "";

    // 3. Post to Platforms
    if (platform === 'twitter') {
        let mediaId = undefined;
        if (imageBuffer) {
            const { uploadMedia } = await import('@/lib/twitter');
            const uploadedId = await uploadMedia(imageBuffer);
            if (uploadedId) mediaId = uploadedId;
        }
        result = await postToTwitter(content, mediaId);
        successMsg = `Posted to Twitter ${mediaId ? '(with Image)' : ''}`;

    } else if (platform === 'linkedin') {
        let assetUrn = undefined;
        if (imageBuffer) {
            const { uploadLinkedInImage } = await import('@/lib/linkedin');
            const uploadedUrn = await uploadLinkedInImage(imageBuffer);
            if (uploadedUrn) assetUrn = uploadedUrn;
        }
        result = await postToLinkedIn(content, assetUrn);
        successMsg = `Posted to LinkedIn ${assetUrn ? '(with Image)' : ''}`;
    }

    if (result) {
        await PostHistory.create({ pillar, content, platform });
        return NextResponse.json({ success: true, platform, pillar, content, result, message: successMsg });
    } else {
        return NextResponse.json({ error: "Failed to post to platform", content }, { status: 500 });
    }

  } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : String(error);
      return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}
