# Instagram Scraping Setup

## ⚠️ Important: Account Safety

**New accounts are at HIGH RISK of being disabled** when used for automated scraping. Instagram aggressively detects and bans bot-like behavior, especially on new accounts.

### Risk Factors:
- ✅ **Lower Risk**: Established accounts (6+ months old, with real activity)
- ⚠️ **Medium Risk**: Accounts with some activity (posts, followers, engagement)
- 🔴 **HIGH RISK**: Brand new accounts (just created, no activity)

### Recommendations for New Accounts:

1. **Warm up the account first** (before scraping):
   - Post 3-5 photos/videos manually
   - Follow 10-20 accounts
   - Like and comment on posts
   - Use the account normally for 1-2 weeks

2. **Start slow**:
   - First scrape: Only 1-2 videos
   - Wait 24 hours between scrapes
   - Gradually increase to 5 videos max

3. **Use an established account if possible**:
   - Personal accounts with history are much safer
   - Consider using a dedicated account that's been active for months

4. **Monitor for warnings**:
   - Check email for Instagram security alerts
   - If you get "suspicious activity" warnings, stop immediately

## Configuration

1. **Create a `.env` file in the `backend/` directory:**

```bash
cd backend
touch .env
```

2. **Add your Instagram credentials:**

```env
IG_USERNAME=your_instagram_username
IG_PASSWORD=your_instagram_password
```

**Important Notes:**
- Use a real Instagram account (not a business account for best results)
- The account should not have 2FA enabled, or you'll need to handle 2FA challenges
- Instagram may require verification codes on first login from new devices
- Rate limiting: Instagram may temporarily block accounts that make too many requests

## Understanding Instagram Scraping

### Why Do I Need to Log In?

**You don't need a password to VIEW public Instagram accounts on the web**, but the scraper uses Instagram's Private API which **requires authentication** (logging in with an account).

**Key Points:**
- The account you log in with (`IG_USERNAME`/`IG_PASSWORD`) is **your account** - used to authenticate with Instagram's API
- The account you're **scraping** (the username you enter in the CMS) can be **any public account**
- These can be **different accounts** - you log in with one account to scrape another

### Private Accounts

If the account you're trying to scrape is **private**, you must:
1. Log in to Instagram on the web with your `IG_USERNAME` account
2. Go to `https://www.instagram.com/[username]/`
3. Click "Follow" to follow that private account
4. Wait for them to accept your follow request (if required)
5. Then try scraping again

The scraper will now detect if an account is private and provide helpful error messages.

## How It Works

1. The scraper authenticates using your Instagram credentials
2. It fetches the user's feed (posts, reels, videos)
3. Filters for video content (reels, videos, carousel videos)
4. Downloads the video files and thumbnails (with delays to mimic human behavior)
5. Saves metadata to the database

**Safety Features Built In:**
- 2-second delay after login
- 3-second delays between video downloads
- User-agent headers to appear more legitimate
- Simulates pre/post login flows to avoid detection

## Troubleshooting

**"Instagram credentials not configured"**
- Make sure `.env` file exists in `backend/` directory
- Verify `IG_USERNAME` and `IG_PASSWORD` are set correctly

**"Login failed" or "Challenge required" or "We can send you an email"**
- Instagram requires email verification for new devices/IPs
- **Solution:**
  1. Log in to Instagram manually through a web browser first
  2. Complete any security checks or email verification
  3. Wait 24 hours after manual login
  4. Try scraping again
- This is especially common for:
  - New accounts
  - Accounts logging in from new devices
  - Accounts with suspicious activity
- The account must be "warmed up" by logging in manually first

**"Network Error"**
- Make sure the backend server is running (`cd backend && npm run dev`)
- Check that port 3001 is not blocked
- Verify your internet connection

**Rate Limiting**
- Instagram may temporarily block accounts after multiple requests
- Wait 15-30 minutes before trying again
- For new accounts: Wait 24 hours between scrapes
- Consider using multiple accounts for production use

**Account Disabled/Banned**
- If your account gets disabled, you may receive an email
- You can try to appeal through Instagram's help center
- For production: Use established accounts or Instagram's official API

## Alternative: Using Instagram Basic Display API

For production, consider using Instagram's official API:
- Instagram Basic Display API (for personal accounts)
- Instagram Graph API (for business accounts)

These require app registration and OAuth flow but are more reliable.
