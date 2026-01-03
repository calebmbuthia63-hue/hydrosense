# USSD Endpoint Test Script
# Tests the USSD callback endpoint

Write-Host "`n=== USSD Endpoint Test ===" -ForegroundColor Cyan
Write-Host ""

# Test 1: Health Check
Write-Host "Test 1: Health Check" -ForegroundColor Yellow
try {
    $health = Invoke-RestMethod -Uri "http://localhost:3000/api/ussd/health" -Method GET
    Write-Host "✓ Health check passed" -ForegroundColor Green
    $health | ConvertTo-Json
} catch {
    Write-Host "✗ Health check failed: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

Write-Host ""

# Test 2: USSD Callback (Initial Menu)
Write-Host "Test 2: USSD Callback - Initial Menu" -ForegroundColor Yellow
$timestamp = Get-Date -Format 'yyyyMMddHHmmss'
$body = @{
    sessionId = "test_$timestamp"
    phoneNumber = "254712345678"
    serviceCode = "*384*24411#"
    text = ""
}

try {
    $response = Invoke-WebRequest -Uri "http://localhost:3000/api/ussd/callback" -Method POST -ContentType "application/x-www-form-urlencoded" -Body $body -UseBasicParsing
    Write-Host "✓ Callback test passed" -ForegroundColor Green
    Write-Host "Status Code: $($response.StatusCode)" -ForegroundColor Cyan
    Write-Host "`nResponse:" -ForegroundColor Yellow
    Write-Host $response.Content -ForegroundColor White
    
    # Verify response format
    if ($response.Content -match '^CON ') {
        Write-Host "`n✓ Response format correct (starts with CON)" -ForegroundColor Green
    } elseif ($response.Content -match '^END ') {
        Write-Host "`n✓ Response format correct (starts with END)" -ForegroundColor Green
    } else {
        Write-Host "`n⚠ Warning: Response doesn't start with CON or END" -ForegroundColor Yellow
    }
} catch {
    Write-Host "✗ Callback test failed: $($_.Exception.Message)" -ForegroundColor Red
    if ($_.Exception.Response) {
        $stream = $_.Exception.Response.GetResponseStream()
        $reader = New-Object System.IO.StreamReader($stream)
        $responseBody = $reader.ReadToEnd()
        Write-Host "Response: $responseBody" -ForegroundColor Red
    }
    exit 1
}

Write-Host ""

# Test 3: USSD Test Endpoint
Write-Host "Test 3: USSD Test Endpoint" -ForegroundColor Yellow
try {
    $test = Invoke-RestMethod -Uri "http://localhost:3000/api/ussd/test?phone=254712345678" -Method GET
    Write-Host "✓ Test endpoint passed" -ForegroundColor Green
    $test | ConvertTo-Json -Depth 5
} catch {
    Write-Host "✗ Test endpoint failed: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host ""
Write-Host "All Tests Complete" -ForegroundColor Cyan
Write-Host ""

