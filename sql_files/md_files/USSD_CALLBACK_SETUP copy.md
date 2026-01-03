# USSD Callback URL Setup Guide

## Callback URL

The USSD callback URL for Turkana Water & Sewerage is:

```
https://your-domain.com/api/ussd/callback
```

For local development:
```
http://localhost:3000/api/ussd/callback
```

For production (example):
```
https://turkawasco.co.ke/api/ussd/callback
```

## USSD Code

**Dial Code:** `*384*24411#`

## Endpoint Details

### Main Callback Endpoint
- **URL:** `/api/ussd/callback`
- **Method:** `POST`
- **Content-Type:** Supports both `application/x-www-form-urlencoded` and `application/json`

### Request Format

The endpoint accepts requests in multiple formats (handles different telecom provider formats):

#### Format 1: Form Data (Most Common)
```
POST /api/ussd/callback
Content-Type: application/x-www-form-urlencoded

sessionId=ABC123XYZ
phoneNumber=254712345678
serviceCode=*384*24411#
text=1*2*3
```

#### Format 2: JSON
```json
POST /api/ussd/callback
Content-Type: application/json

{
  "sessionId": "ABC123XYZ",
  "phoneNumber": "254712345678",
  "serviceCode": "*384*24411#",
  "text": "1*2*3"
}
```

#### Format 3: Alternative Field Names
The endpoint also accepts these alternative field names:
- `session_id` or `sessionId`
- `phone_number` or `phoneNumber`
- `service_code` or `serviceCode`
- `input` or `text`

### Response Format

The endpoint returns plain text (USSD format):

**CON** (Continue) - Shows menu and waits for input:
```
CON Welcome to Turkana Water & Sewerage Services

Select Option:
1. Check Account Balance
2. Pay Water Bill
...
```

**END** (End) - Terminates session:
```
END ACCOUNT BALANCE
Account: TUR-ACC-2024-IND-001234
Name: John Doe
Balance: KES 1,500.75 CR
```

## Configuration with Telecom Providers

### Safaricom (Kenya)

1. **Register USSD Application:**
   - Contact Safaricom Business Support
   - Provide your callback URL
   - Request USSD code: `*384*24411#`

2. **Required Information:**
   - Company Name: Turkana Water & Sewerage Company
   - Callback URL: `https://your-domain.com/api/ussd/callback`
   - USSD Code: `*384*456#`
   - Service Description: Water bill payment and customer service

3. **Safaricom API Portal:**
   - Login to https://developer.safaricom.co.ke/
   - Navigate to USSD Services
   - Register new USSD application
   - Configure callback URL

### Airtel (Kenya)

1. **Contact Airtel Business:**
   - Email: business@airtel.com
   - Provide callback URL and USSD code request

2. **Required Information:**
   - Callback URL: `https://your-domain.com/api/ussd/callback`
   - USSD Code: `*384*456#`
   - Company registration documents

### Other Providers

Similar process for other telecom providers in Kenya:
- Telkom Kenya
- Equitel

## Testing

### Local Testing

Use the test endpoint:

```bash
# Test initial menu
curl "http://localhost:3000/api/ussd/test?phone=254712345678&input="

# Test balance check
curl "http://localhost:3000/api/ussd/test?phone=254712345678&input=1"

# Test payment flow
curl "http://localhost:3000/api/ussd/test?phone=254712345678&input=2*1"
```

### Production Testing

1. **Use ngrok for local testing:**
   ```bash
   ngrok http 3000
   ```
   Then use the ngrok URL as callback: `https://abc123.ngrok.io/api/ussd/callback`

2. **Test with actual phone:**
   - Dial `*384*456#`
   - Follow menu prompts
   - Check server logs for requests

## Request/Response Examples

### Example 1: Initial Menu Request
**Request:**
```
POST /api/ussd/callback
sessionId=ABC123
phoneNumber=254712345678
serviceCode=*384*24411#
text=
```

**Response:**
```
CON Welcome to Turkana Water & Sewerage Services

Select Option:
1. Check Account Balance
2. Pay Water Bill
3. View Last Bill
4. Report Fault/Leakage
5. Request Callback
6. Check Water Schedule
7. Register Complaint
8. Change Language

0. Exit
```

### Example 2: Check Balance Request
**Request:**
```
POST /api/ussd/callback
sessionId=ABC123
phoneNumber=254712345678
serviceCode=*384*24411#
text=1
```

**Response:**
```
END ACCOUNT BALANCE
Account: TUR-ACC-2024-IND-001234
Name: John Doe
Balance: KES 1,500.75 CR
Last Payment: 15/01/2024

Pay via M-Pesa:
Lipa Number: 888888
Account: 254712345678
```

### Example 3: Payment Flow
**Request (Step 1):**
```
text=2
```

**Response:**
```
CON BILL PAYMENT
Enter Amount to Pay (KES):
Or select:
1. Pay Full Balance
2. Pay Minimum Amount (KES 500)
3. Pay Other Amount

99. Back
```

**Request (Step 2):**
```
text=2*1
```

**Response:**
```
CON CONFIRM PAYMENT
Amount: KES 1,500.75
To: Turkana Water & Sewerage
Account: 254712345678
Name: John Doe

1. Confirm & Pay via M-Pesa
2. Cancel
```

## Security Considerations

1. **HTTPS Required:**
   - Production callback URL must use HTTPS
   - SSL certificate required

2. **IP Whitelisting:**
   - Whitelist telecom provider IPs (if possible)
   - Safaricom IP ranges: Contact Safaricom for IP list

3. **Request Validation:**
   - Validate phone number format
   - Validate session IDs
   - Rate limiting (prevent abuse)

4. **Authentication:**
   - Some providers require API keys/tokens
   - Store securely in environment variables

## Environment Variables

Add to your `.env` file:

```env
# USSD Configuration
USSD_CODE=*384*24411#
USSD_SESSION_TIMEOUT=300000

# Telecom Provider IPs (if whitelisting)
SAFARICOM_IP_RANGES=xxx.xxx.xxx.xxx/xx

# Callback URL (for reference)
USSD_CALLBACK_URL=https://your-domain.com/api/ussd/callback
```

## Monitoring

### Health Check
```bash
curl http://localhost:3000/api/ussd/health
```

Response:
```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "service": "Turkana USSD Service",
  "code": "*384*24411#"
}
```

### Logging

The service logs all requests:
- Session IDs
- Phone numbers (masked in production)
- User selections
- Errors

Check server logs for:
```
[USSD] Received request: { sessionId: '...', phoneNumber: '...', ... }
[USSD] Processing request - Session: ..., Phone: ..., Text: '...'
```

## Troubleshooting

### Common Issues

1. **Callback not receiving requests:**
   - Check URL is accessible (HTTPS required)
   - Verify firewall/security group allows traffic
   - Check telecom provider configuration

2. **Session timeout:**
   - Default: 5 minutes
   - Adjust `SESSION_TIMEOUT` if needed

3. **Invalid phone numbers:**
   - Service auto-formats phone numbers
   - Supports: 254XXXXXXXXX, 07XXXXXXXX, 7XXXXXXXX

4. **Response too long:**
   - USSD has 182 character limit per screen
   - Service automatically truncates if needed

## Support

For issues or questions:
- Check server logs: `[USSD]` prefix
- Test endpoint: `/api/ussd/test`
- Health check: `/api/ussd/health`

