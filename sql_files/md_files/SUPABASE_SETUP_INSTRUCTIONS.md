# Supabase Setup Instructions

## Option 1: Run SQL Script in Supabase Dashboard (Recommended)

1. **Open Supabase Dashboard:**
   - Go to your Supabase project
   - Navigate to **SQL Editor**

2. **Run the SQL Script:**
   - Open the file `supabase-seed.sql`
   - Copy all the SQL code
   - Paste it into the SQL Editor in Supabase
   - Click **Run** or press `Ctrl+Enter`

3. **Verify:**
   - The script will create the `schemes` table
   - Update the `zones` table with `scheme_id` column
   - Add `zone_id` to `customers` table
   - Insert all 5 schemes and 10 zones
   - Show a summary at the end

## Option 2: Complete Drizzle Push (If you prefer)

1. **In your terminal where `db:push` is waiting:**
   - Select the first option: `+ access_logs` (create table)
   - Press Enter
   - Wait for it to complete

2. **Then run the seed script:**
   ```bash
   npm run seed
   ```

## Option 3: Use the API Endpoint (If server is running)

If your server is already running:

```bash
curl -X POST http://localhost:3000/api/seed
```

Or in browser console:
```javascript
fetch('/api/seed', { method: 'POST' })
  .then(res => res.json())
  .then(data => console.log(data));
```

## What Gets Created

### Schemes (5):
1. **Katilu Scheme** - 5 zones
2. **Lokori Scheme** - 1 zone  
3. **Kakuma Scheme** - 1 zone
4. **Lake Zone Scheme** - 2 zones
5. **Lorugum Scheme** - 1 zone

### Zones (10):
- Katilu Center Zone
- Lopur Zone
- Korinyang Zone
- Lokapel Zone
- Kalemngorok Zone
- Lokori Center Zone
- Gold Zone
- Nachukui Zone
- Lowoarengak Zone
- Nadapal Zone

## Verification

After running the SQL script, you should see a summary table showing:
- Scheme name
- Number of zones per scheme
- List of zones

If you see all 5 schemes with their zones listed, the data has been successfully added!

