# Database Export Guide

## Current Setup
- **Database**: PostgreSQL (via Supabase)
- **ORM**: Drizzle ORM
- **Location**: Cloud (Supabase)

## Option 1: Export PostgreSQL Data (Keep PostgreSQL)

### Export from Supabase
1. **Via Supabase Dashboard:**
   - Go to your Supabase project
   - Navigate to "Database" → "Backups"
   - Download a backup or use the SQL Editor to export

2. **Via pg_dump (Command Line):**
   ```bash
   pg_dump -h <supabase-host> -U postgres -d postgres -F c -f backup.dump
   ```

3. **Export Specific Tables:**
   - Use the SQL scripts in this project to export data
   - Run queries in Supabase SQL Editor and export as CSV/JSON

### Use PostgreSQL Locally (Recommended)
Instead of XAMPP, use PostgreSQL locally:

1. **Install PostgreSQL:**
   - Download from: https://www.postgresql.org/download/
   - Or use Docker: `docker run -e POSTGRES_PASSWORD=password -p 5432:5432 postgres`

2. **Import Your Data:**
   ```bash
   psql -U postgres -d your_database < backup.sql
   ```

3. **Update .env:**
   ```env
   DATABASE_URL=postgresql://postgres:password@localhost:5432/your_database
   ```

## Option 2: Convert to MySQL/MariaDB (For XAMPP)

### Step 1: Export PostgreSQL Schema & Data
Run this in Supabase SQL Editor to export all data:

```sql
-- Export all customers
COPY customers TO STDOUT WITH CSV HEADER;

-- Export all zones
COPY zones TO STDOUT WITH CSV HEADER;

-- Export all schemes
COPY schemes TO STDOUT WITH CSV HEADER;
```

### Step 2: Convert Schema to MySQL
PostgreSQL and MySQL have differences:
- `SERIAL` → `AUTO_INCREMENT`
- `TEXT` → `TEXT` or `VARCHAR(255)`
- `TIMESTAMP` → `DATETIME`
- `NUMERIC` → `DECIMAL`

### Step 3: Import to XAMPP MySQL
1. Start XAMPP (Apache + MySQL)
2. Open phpMyAdmin (http://localhost/phpmyadmin)
3. Create a new database
4. Import converted SQL file

## Option 3: Use Both (Hybrid Approach)

Keep PostgreSQL for development, use MySQL for specific needs:

1. **Export data as CSV/JSON** from Supabase
2. **Import into MySQL** for specific queries
3. **Keep PostgreSQL** as primary database

## Quick Export Scripts

### Export All Tables to CSV
```sql
-- Run in Supabase SQL Editor
\copy customers TO 'customers.csv' CSV HEADER;
\copy zones TO 'zones.csv' CSV HEADER;
\copy schemes TO 'schemes.csv' CSV HEADER;
```

### Export as SQL INSERT Statements
```sql
-- Generate INSERT statements for customers
SELECT 'INSERT INTO customers (first_name, last_name, national_id, ...) VALUES (' || 
       quote_literal(first_name) || ', ' ||
       quote_literal(last_name) || ', ' ||
       quote_literal(national_id) || ', ...);'
FROM customers;
```

## Recommended: Stay with PostgreSQL

**Why PostgreSQL is better for this project:**
- ✅ Already set up and working
- ✅ Better JSON support
- ✅ Advanced features (PostGIS for GIS data)
- ✅ Drizzle ORM is optimized for PostgreSQL
- ✅ Supabase provides free hosting

**If you need XAMPP for PHP/MySQL:**
- Use it for separate PHP applications
- Keep PostgreSQL for this Node.js/TypeScript project
- They can coexist on the same machine

## Need Help?

If you want to:
- **Export data**: I can create export scripts
- **Convert to MySQL**: I can create a MySQL schema
- **Set up local PostgreSQL**: I can provide setup instructions

Let me know what you prefer!

