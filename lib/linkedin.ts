
import axios from 'axios';

const LINKEDIN_ACCESS_TOKEN = process.env.LINKEDIN_ACCESS_TOKEN;
let LINKEDIN_PERSON_ID: string | undefined | null = process.env.LINKEDIN_PERSON_ID;

async function getLinkedInPersonId(): Promise<string | null> {
  // Always fetch fresh ID to ensure it matches the token (prevents 403 Forbidden if env ID is stale)
  // if (LINKEDIN_PERSON_ID) return LINKEDIN_PERSON_ID; 
  
  if (!LINKEDIN_ACCESS_TOKEN) return null;

  try {
    const response = await axios.get('https://api.linkedin.com/v2/userinfo', {
      headers: {
        'Authorization': `Bearer ${LINKEDIN_ACCESS_TOKEN}`,
      }
    });
    
    if (response.data && response.data.sub) {
      LINKEDIN_PERSON_ID = response.data.sub;
      return LINKEDIN_PERSON_ID || null;
    }
  } catch (error) {
    console.warn("Failed to fetch LinkedIn ID from userinfo, trying /me", error);
  }

  try {
    const response = await axios.get('https://api.linkedin.com/v2/me', {
       headers: {
        'Authorization': `Bearer ${LINKEDIN_ACCESS_TOKEN}`,
      }
    });

     if (response.data && response.data.id) {
       LINKEDIN_PERSON_ID = response.data.id;
       return LINKEDIN_PERSON_ID || null;
     }
  } catch (error) {
     console.error("Failed to fetch LinkedIn ID", error);
  }

  return null;
}


// Step 1: Initialize Upload using Images API (Simpler, preferred for images)
async function registerUpload(personId: string): Promise<{ uploadUrl: string; asset: string } | null> {
    try {
        const response = await axios.post(
            'https://api.linkedin.com/rest/images?action=initializeUpload',
            {
                initializeUploadRequest: {
                    owner: `urn:li:person:${personId}`
                }
            },
            {
                headers: {
                    'Authorization': `Bearer ${LINKEDIN_ACCESS_TOKEN}`,
                    'Content-Type': 'application/json',
                    'LinkedIn-Version': '202411',
                    'X-Restli-Protocol-Version': '2.0.0'
                }
            }
        );
        
        const uploadUrl = response.data.value.uploadUrl;
        const asset = response.data.value.image; // Returns urn:li:image:...
        return { uploadUrl, asset };
    } catch (error: any) {
        console.error("LinkedIn Initialize Upload Failed:", error.response?.data || error.message);
        return null;
    }
}

// Step 2: Upload Binary (Same logical step, just simpler auth sometimes)
async function uploadImage(uploadUrl: string, buffer: ArrayBuffer): Promise<boolean> {
    try {
        console.log("Uploading to URL (length):", uploadUrl.length);
        // NOTE: The uploadUrl is usually a pre-signed URL (e.g. S3) that ALREADY includes authentication in the query params.
        // Adding the 'Authorization' header here actually CAUSES a 400/403 error because it alters the signed request.
        await axios.put(uploadUrl, Buffer.from(buffer), {
            headers: { 
                 'Content-Type': 'application/octet-stream' 
            }
        });
        return true;
    } catch (error: any) {
        console.error("LinkedIn Image Upload Failed:", error.message);
        return false;
    }
}

// Helper to run the full flow
export async function uploadLinkedInImage(buffer: ArrayBuffer): Promise<string | null> {
    const personId = await getLinkedInPersonId();
    if (!personId) return null;

    const registerData = await registerUpload(personId);
    if (!registerData) return null;

    const success = await uploadImage(registerData.uploadUrl, buffer);
    if (!success) return null;

    return registerData.asset;
}

export async function postToLinkedIn(text: string, imageUrn?: string) {
  if (!LINKEDIN_ACCESS_TOKEN) {
    console.error("LinkedIn access token missing");
    return null;
  }

  const personId = await getLinkedInPersonId();
  if (!personId) {
    console.error("Could not resolve LinkedIn Person ID");
    return null;
  }

  const postData: any = {
    author: `urn:li:person:${personId}`,
    commentary: text,
    visibility: "PUBLIC",
    distribution: {
      feedDistribution: "MAIN_FEED",
      targetEntities: [],
      thirdPartyDistributionChannels: []
    },
    lifecycleState: "PUBLISHED",
    isReshareDisabledByAuthor: false
  };

  if (imageUrn) {
      postData.content = {
          media: {
              title: "Post Image",
              id: imageUrn
          }
      };
  }

  try {
    const response = await axios.post('https://api.linkedin.com/rest/posts', postData, {
      headers: {
        'Authorization': `Bearer ${LINKEDIN_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
        'X-Restli-Protocol-Version': '2.0.0',
        'LinkedIn-Version': '202411'
      }
    });
    
    const postId = response.headers['x-restli-id'] || response.headers['x-linkedin-id'] || 'posted-successfully';
    console.log("LinkedIn post successful:", postId);
    return { id: postId, ...response.data };
  } catch (error: any) {
    console.error("Error posting to LinkedIn:", error.message);
    if (error.response) {
      console.error("LinkedIn Error Response Data:", JSON.stringify(error.response.data, null, 2));
    }
    return null;
  }
}
