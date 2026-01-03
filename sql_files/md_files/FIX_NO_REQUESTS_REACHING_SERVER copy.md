# Fix: No Requests Reaching Server

## Problem
When dialing `*384*24411#`, no logs appear in the server console. This means Africa's Talking requests are not reaching your server.

## Root Causes

### 1. ngrok Browser Verification (Most Common)
ngrok free tier shows a browser verification page that blocks automated requests from Africa's Talking.

**Symptoms:**
- First request to ngrok URL opens browser page
- Subsequent automated requests fail
- No logs appear in server

**Solution:**
```bash
# Get authtoken from https://dashboard.ngrok.com/
ngrok config add-authtoken YOUR_AUTHTOKEN

# Restart ngrok
ngrok http 3000
```

### 2. ngrok Tunnel Not Running
The ngrok tunnel may have stopped or expired.

**Check:**
```powershell
Get-Process -Name ngrok
```

**Fix:**
```bash
ngrok http 3000
```

### 3. Callback URL Not Configured
The callback URL might not be set in Africa's Talking dashboard.

**Check:**
1. Login to https://account.africastalking.com/
2. Go to USSD → Service Codes
3. Verify `*384*24411#` has callback URL set
4. URL should be: `https://c0bf852f79c2.ngrok-free.app/api/ussd/callback`

### 4. Wrong Callback URL
The URL in dashboard might be incorrect or outdated.

**Verify:**
- Current ngrok URL: `https://c0bf852f79c2.ngrok-free.app`
- Callback endpoint: `/api/ussd/callback`
- Full URL: `https://c0bf852f79c2.ngrok-free.app/api/ussd/callback`

## Step-by-Step Fix

### Step 1: Verify ngrok is Running

```powershell
# Check if ngrok process exists
Get-Process -Name ngrok

# If not running, start it:
# Open new terminal and run:
ngrok http 3000
```

### Step 2: Test ngrok URL Accessibility

```powershell
# Test health endpoint
Invoke-WebRequest -Uri "https://c0bf852f79c2.ngrok-free.app/api/ussd/health" -Method GET

# Test callback endpoint
$body = @{sessionId='test123'; phoneNumber='254712345678'; serviceCode='*384*24411#'; text=''}
Invoke-WebRequest -Uri "https://c0bf852f79c2.ngrok-free.app/api/ussd/callback" -Method POST -ContentType "application/x-www-form-urlencoded" -Body $body
```

**If you see:**
- **Browser verification page** → Use ngrok authtoken
- **403 Forbidden** → ngrok blocking requests, use authtoken
- **404 Not Found** → ngrok tunnel down, restart ngrok
- **Connection timeout** → ngrok not running or wrong URL

### Step 3: Use ngrok Authtoken (Recommended)

1. **Sign up for free ngrok account:**
   - Go to https://dashboard.ngrok.com/
   - Sign up (free)
   - Get your authtoken

2. **Configure ngrok:**
   ```bash
   ngrok config add-authtoken YOUR_AUTHTOKEN
   ```

3. **Restart ngrok:**
   ```bash
   ngrok http 3000
   ```

4. **Get new URL:**
   - Check ngrok terminal for new URL
   - Update callback URL in Africa's Talking dashboard

### Step 4: Verify Callback URL in Dashboard

1. Login to Africa's Talking: https://account.africastalking.com/
2. Navigate to **USSD** → **Service Codes**
3. Find or create: `*384*24411#`
4. Set **Callback URL**: `https://YOUR_NGROK_URL.ngrok-free.app/api/ussd/callback`
5. Set **Method**: POST
6. Set **Content-Type**: application/x-www-form-urlencoded
7. **Save** configuration

### Step 5: Test End-to-End

1. **Start server:**
   ```bash
   npm run dev
   ```

2. **Start ngrok:**
   ```bash
   ngrok http 3000
   ```

3. **Watch server logs:**
   - Look for `[USSD]` entries
   - Should see: `[USSD] [req_xxx] ===== NEW REQUEST =====`

4. **Dial USSD code:**
   - Dial `*384*24411#` from phone
   - Watch server console for logs

5. **Check ngrok dashboard:**
   - Open http://localhost:4040
   - Go to "Inspect" tab
   - See incoming requests

## Alternative: Deploy to Production

For reliable service without ngrok issues:

### Deploy to Vercel (Recommended)

```bash
npm i -g vercel
vercel login
vercel

# Get production URL
# Example: https://turkawasco.vercel.app
# Update callback URL in dashboard to:
# https://turkawasco.vercel.app/api/ussd/callback
```

### Deploy to Railway

1. Go to https://railway.app
2. New Project → Deploy from GitHub
3. Connect repository
4. Set environment variables
5. Deploy
6. Get URL: `https://your-app.railway.app`
7. Update callback URL in dashboard

## Diagnostic Checklist

Before testing from phone:

- [ ] Server is running (`npm run dev`)
- [ ] ngrok is running (`ngrok http 3000`)
- [ ] ngrok URL is accessible (test with PowerShell)
- [ ] No browser verification page (use authtoken if needed)
- [ ] Callback URL configured in Africa's Talking dashboard
- [ ] Service code is active/enabled
- [ ] Server logs show test requests (when testing manually)
- [ ] ngrok dashboard shows requests (http://localhost:4040)

## Monitoring

### Watch Server Logs

When you dial the USSD code, you should see:
```
[USSD] [req_xxx] ===== NEW REQUEST =====
[USSD] [req_xxx] Timestamp: ...
[USSD] [req_xxx] Method: POST
[USSD] [req_xxx] Body (raw): {...}
```

**If you don't see these logs:**
- Requests aren't reaching the server
- Check ngrok status
- Check callback URL configuration
- Test ngrok URL manually

### Check ngrok Dashboard

1. Open http://localhost:4040
2. Go to "Inspect" tab
3. See all incoming requests
4. Check request/response details
5. Look for errors or timeouts

## Quick Test Commands

```powershell
# Test local endpoint
$body = @{sessionId='test123'; phoneNumber='254712345678'; serviceCode='*384*24411#'; text=''}
Invoke-WebRequest -Uri "http://localhost:3000/api/ussd/callback" -Method POST -ContentType "application/x-www-form-urlencoded" -Body $body

# Test ngrok endpoint
Invoke-WebRequest -Uri "https://c0bf852f79c2.ngrok-free.app/api/ussd/callback" -Method POST -ContentType "application/x-www-form-urlencoded" -Body $body

# Check ngrok status
Get-Process -Name ngrok
```

## Most Likely Solution

**Use ngrok authtoken:**
1. Sign up at https://dashboard.ngrok.com/
2. Get authtoken
3. Run: `ngrok config add-authtoken YOUR_AUTHTOKEN`
4. Restart ngrok: `ngrok http 3000`
5. Update callback URL in dashboard with new ngrok URL

**Or deploy to production** for a permanent, reliable solution.

