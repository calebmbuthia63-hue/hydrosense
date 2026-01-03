# Seeding Database with Schemes and Zones

If you see "No schemes found" message, you need to seed the database with the schemes and zones.

## Option 1: Using the Seed Script (Recommended)

Run the seed script directly:

```bash
npm run seed
```

This will create:
- 5 Schemes (Katilu, Lokori, Kakuma, Lake Zone, Lorugum)
- 10 Zones (distributed across the schemes)

## Option 2: Using the API Endpoint

If the server is running, you can call the seed endpoint:

```bash
curl -X POST http://localhost:3000/api/seed
```

Or use a tool like Postman or your browser's developer console:

```javascript
fetch('/api/seed', { method: 'POST' })
  .then(res => res.json())
  .then(data => console.log(data));
```

## Option 3: Automatic Seeding

The database should automatically seed when the server starts (if no schemes exist). If it doesn't work:

1. Check the server console for error messages
2. Make sure the database schema is pushed: `npm run db:push`
3. Restart the server: `npm run dev`

## What Gets Created

### Schemes:
1. **Katilu Scheme** - 5 zones
   - Katilu Center Zone
   - Lopur Zone
   - Korinyang Zone
   - Lokapel Zone
   - Kalemngorok Zone

2. **Lokori Scheme** - 1 zone
   - Lokori Center Zone

3. **Kakuma Scheme** - 1 zone
   - Gold Zone

4. **Lake Zone Scheme** - 2 zones
   - Nachukui Zone
   - Lowoarengak Zone

5. **Lorugum Scheme** - 1 zone
   - Nadapal Zone

## Troubleshooting

If seeding fails:

1. **Check database connection**: Make sure `DATABASE_URL` is set in `.env`
2. **Check schema**: Run `npm run db:push` to ensure all tables exist
3. **Check logs**: Look for error messages in the console
4. **Manual check**: Query the database to see if schemes table exists:
   ```sql
   SELECT * FROM schemes;
   ```

