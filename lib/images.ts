
import axios from 'axios';

/**
 * Generates an image using Pollinations.ai (Free, No Key)
 * @param prompt The image description
 * @returns ArrayBuffer of the image
 */
export async function generateImage(prompt: string): Promise<ArrayBuffer | null> {
  try {
    // Pollinations URL format: https://image.pollinations.ai/prompt/{prompt}
    // We encode the prompt component
    const encodedPrompt = encodeURIComponent(prompt);
    const url = `https://image.pollinations.ai/prompt/${encodedPrompt}`;
    
    console.log(`Generating image for prompt: "${prompt}"`);

    const response = await axios.get(url, {
      responseType: 'arraybuffer' // Important to get binary data
    });

    return response.data;
  } catch (error) {
    console.error("Failed to generate image:", error);
    return null;
  }
}
