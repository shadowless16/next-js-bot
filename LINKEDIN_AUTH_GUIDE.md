# ⚠️ LinkedIn Authentication Error (401)

Your LinkedIn Access Token has expired or is invalid, which is why posting is failing with a `401 Unauthorized` error.

## 🚀 How to Fix

Since we are using a simple Access Token setup (without a full database-backed OAuth flow), you need to manually refresh the token.

### Steps to get a new token:

1.  **Go to LinkedIn Developers**: [https://www.linkedin.com/developers/apps](https://www.linkedin.com/developers/apps)
2.  Select your App.
3.  Click on the **"Auth"** tab.
4.  Under **"OAuth 2.0 tools"**, click the link to the **Token Generator** (or go to [https://www.linkedin.com/developers/tools/oauth/token-generator](https://www.linkedin.com/developers/tools/oauth/token-generator)).
5.  Select your App.
6.  Select the scopes: `w_member_social`, `r_liteprofile` (or `openid`, `profile`, `email` depending on what you requested). Ensure `w_member_social` is checked for posting.
7.  Click **Request Access Token**.
8.  **Copy the new Access Token**.

### Update Configuration

1.  Open the `.env.local` file in your project: `c:\Users\akdav\Desktop\bot_poster\python-prototype\next-js-bot\.env.local`
2.  Replace the value of `LINKEDIN_ACCESS_TOKEN` with your new token.
3.  You may also need to check your `LINKEDIN_PERSON_ID` via `https://api.linkedin.com/v2/me` (using the new token) if it changed, but usually the ID stays the same.

Once updated, try the manual post button again!
