# USSD Callback URL Setup - Getting a Valid Web URL

## Requirements for USSD Callback URL

A **valid web URL** for USSD callbacks must:
1. ✅ Be publicly accessible (not localhost)
2. ✅ Use HTTPS (required by most telecom providers)
3. ✅ Have a valid SSL certificate
4. ✅ Respond within 5-10 seconds
5. ✅ Return plain text responses

## Options for Getting a Valid URL

### Option 1: Production Deployment (Recommended)

Deploy your application to a hosting service:

#### A. Vercel (Free Tier Available)
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Your URL will be: https://your-project.vercel.app
# USSD Callback: https://your-project.vercel.app/api/ussd/callback
```

#### B. Railway (Easy Deployment)
1. Go to https://railway.app
2. Create new project
3. Connect your GitHub repo
4. Set environment variables
5. Deploy
6. Get URL: `https://your-app.railway.app`
7. USSD Callback: `https://your-app.railway.app/api/ussd/callback`

#### C. Render (Free Tier)
1. Go to https://render.com
2. Create new Web Service
3. Connect repository
4. Set build command: `npm install && npm run build`
5. Set start command: `npm start`
6. Get URL: `https://your-app.onrender.com`
7. USSD Callback: `https://your-app.onrender.com/api/ussd/callback`

#### D. Heroku
```bash
# Install Heroku CLI
heroku create your-app-name

# Deploy
git push heroku main

# Your URL: https://your-app-name.herokuapp.com
# USSD Callback: https://your-app-name.herokuapp.com/api/ussd/callback
```

#### E. DigitalOcean App Platform
1. Go to https://cloud.digitalocean.com/apps
2. Create new app
3. Connect repository
4. Configure build settings
5. Deploy
6. Get URL: `https://your-app.ondigitalocean.app`
7. USSD Callback: `https://your-app.ondigitalocean.app/api/ussd/callback`

### Option 2: Temporary Testing with ngrok (Development)

For testing before production deployment:

```bash
# Install ngrok
# Download from https://ngrok.com/download

# Start your local server
npm run dev

# In another terminal, expose port 3000
ngrok http 3000

# You'll get a URL like: https://abc123.ngrok.io
# USSD Callback: https://abc123.ngrok.io/api/ussd/callback
```

**Note:** ngrok free tier URLs change on restart. For production, use a paid ngrok plan or deploy to a real hosting service.

### Option 3: Custom Domain with SSL

If you have your own domain:

1. **Get a domain** (e.g., from Namecheap, GoDaddy, etc.)
2. **Deploy your app** to a hosting service
3. **Configure DNS** to point to your hosting service
4. **Enable SSL** (most hosting services do this automatically)
5. **Use your domain:** `https://turkawasco.co.ke/api/ussd/callback`

## Quick Setup Guide

### For Immediate Testing (ngrok)

1. **Install ngrok:**
   ```bash
   # Windows: Download from https://ngrok.com/download
   # Or use chocolatey: choco install ngrok
   ```

2. **Start your server:**
   ```bash
   npm run dev
   ```

3. **Expose with ngrok:**
   ```bash
   ngrok http 3000
   ```

4. **Copy the HTTPS URL:**
   ```
   Forwarding: https://abc123def456.ngrok.io -> http://localhost:3000
   ```

5. **Use as callback URL:**
   ```
   https://abc123def456.ngrok.io/api/ussd/callback
   ```

### For Production (Vercel - Easiest)

1. **Install Vercel CLI:**
   ```bash
   npm i -g vercel
   ```

2. **Login:**
   ```bash
   vercel login
   ```

3. **Deploy:**
   ```bash
   vercel
   ```

4. **Set environment variables:**
   ```bash
   vercel env add DATABASE_URL
   vercel env add SESSION_SECRET
   # Add all your .env variables
   ```

5. **Get your URL:**
   ```
   Production: https://your-project.vercel.app
   USSD Callback: https://your-project.vercel.app/api/ussd/callback
   ```

## Environment Variables for Production

Create a `.env.production` or set in your hosting platform:

```env
# Database
DATABASE_URL=your_production_database_url

# Server
PORT=3000
NODE_ENV=production

# Session
SESSION_SECRET=your-secret-key

# USSD Callback URL (for reference)
USSD_CALLBACK_URL=https://your-domain.com/api/ussd/callback

# Other variables...
```

## Testing Your Callback URL

### 1. Test with curl

```bash
# Test the callback endpoint
curl -X POST https://your-domain.com/api/ussd/callback \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "sessionId=test123" \
  -d "phoneNumber=254712345678" \
  -d "serviceCode=*384*24411#" \
  -d "text="
```

Expected response:
```
CON Welcome to Turkana Water & Sewerage Services

Select Option:
1. Check Account Balance
...
```

### 2. Test with the test endpoint

```bash
# Test endpoint (easier for development)
curl "https://your-domain.com/api/ussd/test?phone=254712345678&input="
```

### 3. Health check

```bash
curl https://your-domain.com/api/ussd/health
```

## Registering with Telecom Providers

### Safaricom

1. **Go to:** https://developer.safaricom.co.ke/
2. **Login** or create account
3. **Navigate to:** USSD Services
4. **Register new application:**
   - Application Name: Turkana Water & Sewerage
   - USSD Code: `*384*24411#`
   - **Callback URL:** `https://your-domain.com/api/ussd/callback`
   - Description: Water bill payment and customer service

5. **Submit** and wait for approval

### Airtel

1. **Email:** business@airtel.com
2. **Subject:** USSD Service Registration
3. **Include:**
   - Company name: Turkana Water & Sewerage Company
   - USSD Code: `*384*24411#`
   - **Callback URL:** `https://your-domain.com/api/ussd/callback`
   - Business registration documents

## Important Notes

### HTTPS is Required
- ❌ `http://` URLs will NOT work
- ✅ `https://` URLs are required
- Most hosting services provide SSL automatically

### URL Must Be Accessible
- Must be publicly accessible (not behind firewall)
- Must respond within 5-10 seconds
- Must return plain text (not HTML/JSON for USSD)

### Testing Checklist
- [ ] URL is accessible from internet
- [ ] HTTPS is working (SSL certificate valid)
- [ ] Endpoint responds to POST requests
- [ ] Returns plain text (USSD format)
- [ ] Response time < 5 seconds
- [ ] Health check endpoint works

## Troubleshooting

### "URL not accessible"
- Check if server is running
- Check firewall settings
- Verify DNS is configured correctly
- Test with curl from external network

### "SSL certificate error"
- Ensure HTTPS is enabled
- Check SSL certificate is valid
- Most hosting services handle this automatically

### "Timeout error"
- Check server response time
- Optimize database queries
- Check server resources

### "Invalid response format"
- Ensure endpoint returns plain text
- Check Content-Type header is `text/plain`
- Verify USSD format (CON/END)

## Recommended Hosting Services

| Service | Free Tier | SSL | Ease of Use | Recommendation |
|---------|-----------|-----|-------------|----------------|
| Vercel | ✅ Yes | ✅ Auto | ⭐⭐⭐⭐⭐ | **Best for quick setup** |
| Railway | ✅ Yes | ✅ Auto | ⭐⭐⭐⭐ | Good for full-stack apps |
| Render | ✅ Yes | ✅ Auto | ⭐⭐⭐⭐ | Good alternative |
| Heroku | ❌ No | ✅ Auto | ⭐⭐⭐ | Requires credit card |
| DigitalOcean | ❌ No | ✅ Auto | ⭐⭐⭐ | More control |

## Next Steps

1. **Choose a hosting service** (Vercel recommended for quick start)
2. **Deploy your application**
3. **Get your production URL**
4. **Test the callback endpoint**
5. **Register with telecom providers**
6. **Start receiving USSD requests!**

## Example Production URLs

Once deployed, your URLs will look like:

```
Production App: https://turkawasco.vercel.app
USSD Callback: https://turkawasco.vercel.app/api/ussd/callback
Test Endpoint: https://turkawasco.vercel.app/api/ussd/test
Health Check: https://turkawasco.vercel.app/api/ussd/health
```

Or with custom domain:

```
Production App: https://turkawasco.co.ke
USSD Callback: https://turkawasco.co.ke/api/ussd/callback
```

