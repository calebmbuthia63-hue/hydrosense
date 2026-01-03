# Africa's Talking USSD Setup Guide

## Issue: "Welcome to Africa's Talking" Instead of Custom Menu

If you're seeing "Welcome to Africa's Talking" instead of your custom menu, it means the callback URL is not properly configured or not receiving requests.

## Your USSD Code
**`*384*24411#`**

## Your Callback URL
```
https://c0bf852f79c2.ngrok-free.app/api/ussd/callback
```

## Step-by-Step Configuration

### 1. Login to Africa's Talking Dashboard

1. Go to https://account.africastalking.com/
2. Login to your account
3. Navigate to **USSD** section

### 2. Configure USSD Service Code

1. Go to **USSD** → **Service Codes**
2. Find or create service code: `*384*24411#`
3. Click **Edit** or **Configure**

### 3. Set Callback URL

In the service code configuration:

**Callback URL:**
```
https://c0bf852f79c2.ngrok-free.app/api/ussd/callback
```

**Important Settings:**
- ✅ **Callback URL:** `https://c0bf852f79c2.ngrok-free.app/api/ussd/callback`
- ✅ **Method:** POST
- ✅ **Content-Type:** application/x-www-form-urlencoded

### 4. Save Configuration

Click **Save** or **Update** to save your callback URL.

### 5. Test the Configuration

1. **Test from Dashboard:**
   - Africa's Talking dashboard usually has a "Test" button
   - Use it to send a test request to your callback

2. **Test Manually:**
   ```bash
   curl -X POST https://c0bf852f79c2.ngrok-free.app/api/ussd/callback \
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

3. **Test from Phone:**
   - Dial `*384*24411#`
   - Should see your custom menu, not "Welcome to Africa's Talking"

## Africa's Talking Request Format

Africa's Talking sends POST requests with form-urlencoded data:

```
POST /api/ussd/callback
Content-Type: application/x-www-form-urlencoded

sessionId=ABC123XYZ
phoneNumber=254712345678
serviceCode=*384*24411#
text=
```

**Field Names:**
- `sessionId` - Unique session identifier
- `phoneNumber` - Customer phone number (format: 254XXXXXXXXX)
- `serviceCode` - USSD code dialed
- `text` - User input (empty for initial request)

## Response Format (Africa's Talking)

Your endpoint must return plain text with specific format:

### Continue Session (CON)
```
CON Welcome message

Menu options:
1. Option One
2. Option Two
```

### End Session (END)
```
END Thank you message
```

**Important:**
- Must start with `CON` or `END`
- `CON` keeps session alive, `END` terminates
- Plain text only (no HTML, no JSON)
- Max 182 characters per screen

## Common Issues and Solutions

### Issue 1: Still Seeing "Welcome to Africa's Talking"

**Causes:**
1. Callback URL not configured in dashboard
2. Callback URL not accessible (ngrok not running)
3. ngrok browser verification blocking requests

**Solutions:**
1. ✅ Verify callback URL in Africa's Talking dashboard
2. ✅ Ensure ngrok is running: `ngrok http 3000`
3. ✅ Test callback URL manually with curl
4. ✅ Check server logs for incoming requests
5. ✅ Consider deploying to production (Vercel/Railway) to avoid ngrok issues

### Issue 2: Callback URL Not Receiving Requests

**Check:**
- Server is running: `npm run dev`
- ngrok is running: Check http://localhost:4040
- URL is accessible: Test with curl
- Server logs show requests: Look for `[USSD]` in console

### Issue 3: Wrong Response Format

**Ensure:**
- Response starts with `CON` or `END`
- Plain text only (not JSON)
- Content-Type header is `text/plain`
- Response is under 182 characters per screen

## Verification Checklist

Before testing from phone:

- [ ] Server is running (`npm run dev`)
- [ ] ngrok is running (`ngrok http 3000`)
- [ ] Callback URL configured in Africa's Talking dashboard
- [ ] Callback URL is accessible (test with curl)
- [ ] Server logs show test requests
- [ ] Response format is correct (CON/END)
- [ ] Response is plain text

## Testing Steps

### Step 1: Verify Endpoint is Accessible

```bash
# Health check
curl https://c0bf852f79c2.ngrok-free.app/api/ussd/health

# Should return:
# {"status":"healthy","code":"*384*24411#",...}
```

### Step 2: Test Callback Endpoint

```bash
# Test initial menu
curl -X POST https://c0bf852f79c2.ngrok-free.app/api/ussd/callback \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "sessionId=test123" \
  -d "phoneNumber=254712345678" \
  -d "serviceCode=*384*24411#" \
  -d "text="

# Should return:
# CON Welcome to Turkana Water & Sewerage Services...
```

### Step 3: Check Server Logs

Look for:
```
[USSD] [req_xxx] ===== NEW REQUEST =====
[USSD] [req_xxx] Parsed request data: {...}
[USSD] [req_xxx] Response generated: CON Welcome...
```

### Step 4: Test from Phone

1. Dial `*384*24411#`
2. Should see: "Welcome to Turkana Water & Sewerage Services"
3. NOT: "Welcome to Africa's Talking"

## Africa's Talking Dashboard Configuration

### Required Settings:

1. **Service Code:** `*384*24411#`
2. **Callback URL:** `https://c0bf852f79c2.ngrok-free.app/api/ussd/callback`
3. **Method:** POST
4. **Status:** Active/Enabled

### Optional Settings:

- **Session Timeout:** 300 seconds (5 minutes)
- **Max Session Length:** 10 levels
- **Retry on Failure:** Enabled

## Production Deployment (Recommended)

For reliable service, deploy to production:

### Vercel (Recommended)

```bash
npm i -g vercel
vercel login
vercel

# Get production URL
# Example: https://turkawasco.vercel.app
# Callback: https://turkawasco.vercel.app/api/ussd/callback
```

Then update callback URL in Africa's Talking dashboard to production URL.

## Support

If still not working:

1. **Check Africa's Talking Dashboard:**
   - Verify callback URL is saved
   - Check service code is active
   - View USSD sessions/logs

2. **Check Server Logs:**
   - Look for `[USSD]` entries
   - Check for errors
   - Verify requests are reaching server

3. **Contact Africa's Talking Support:**
   - Email: support@africastalking.com
   - Provide: Service code, callback URL, error logs

## Quick Fix Checklist

- [ ] Callback URL set in Africa's Talking dashboard
- [ ] Server running and accessible
- [ ] ngrok running (for testing) or production URL (for live)
- [ ] Test endpoint returns correct format
- [ ] Server logs show requests
- [ ] Response starts with CON or END
- [ ] Response is plain text

