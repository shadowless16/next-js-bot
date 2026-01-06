
import { TwitterApi } from 'twitter-api-v2';

const client = new TwitterApi({
  appKey: process.env.TWITTER_API_KEY!,
  appSecret: process.env.TWITTER_API_SECRET!,
  accessToken: process.env.TWITTER_ACCESS_TOKEN!,
  accessSecret: process.env.TWITTER_ACCESS_TOKEN_SECRET!,
});

export async function uploadMedia(buffer: ArrayBuffer): Promise<string | null> {
    if (!process.env.TWITTER_API_KEY) return null;
    
    try {
        // Twitter V1.1 API is required for media upload
        const mediaId = await client.v1.uploadMedia(Buffer.from(buffer), { mimeType: 'image/png' });
        return mediaId;
    } catch (error) {
        console.error("Error uploading media to Twitter:", error);
        return null;
    }
}

export async function postToTwitter(text: string, mediaId?: string) {
  if (!process.env.TWITTER_API_KEY) {
    console.error("Twitter credentials missing");
    return null;
  }

  try {
    const rwClient = client.readWrite;
    const payload: any = { text: text };
    
    if (mediaId) {
        payload.media = { media_ids: [mediaId] };
    }

    const result = await rwClient.v2.tweet(payload);
    console.log("Tweet posted successfully:", result.data.id);
    return result.data;
  } catch (error) {
    console.error("Error posting to Twitter:", error);
    return null;
  }
}
