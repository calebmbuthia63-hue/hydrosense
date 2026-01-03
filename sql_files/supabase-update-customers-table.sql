-- ============================================
-- UPDATE CUSTOMERS TABLE AND POPULATE ZONES
-- ============================================
-- This script:
-- 1. Updates the customers table with all required columns from the schema
-- 2. Populates all zones with dummy customers (5-15 per zone)
-- ============================================

-- Step 1: Update customers table structure
DO $$ 
BEGIN
  -- Personal Information columns
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customers' AND column_name = 'first_name') THEN
    ALTER TABLE customers ADD COLUMN first_name TEXT NOT NULL DEFAULT '';
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customers' AND column_name = 'last_name') THEN
    ALTER TABLE customers ADD COLUMN last_name TEXT NOT NULL DEFAULT '';
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customers' AND column_name = 'national_id') THEN
    ALTER TABLE customers ADD COLUMN national_id TEXT UNIQUE;
  END IF;
  
  -- Contact Information columns
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customers' AND column_name = 'primary_phone') THEN
    ALTER TABLE customers ADD COLUMN primary_phone TEXT NOT NULL DEFAULT '';
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customers' AND column_name = 'email') THEN
    ALTER TABLE customers ADD COLUMN email TEXT;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customers' AND column_name = 'physical_address') THEN
    ALTER TABLE customers ADD COLUMN physical_address TEXT;
  END IF;
  
  -- Zone assignment
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customers' AND column_name = 'zone_id') THEN
    ALTER TABLE customers ADD COLUMN zone_id INTEGER REFERENCES zones(id);
  END IF;
  
  -- Customer Category columns
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customers' AND column_name = 'customer_type') THEN
    ALTER TABLE customers ADD COLUMN customer_type TEXT DEFAULT 'individual';
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customers' AND column_name = 'customer_category') THEN
    ALTER TABLE customers ADD COLUMN customer_category TEXT DEFAULT 'domestic';
  END IF;
  
  -- Financial Information columns
  -- Add account_number column without constraints first, then populate and add constraints
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customers' AND column_name = 'account_number') THEN
    -- Add column without UNIQUE and NOT NULL first
    ALTER TABLE customers ADD COLUMN account_number TEXT;
    
    -- Generate unique account numbers for existing rows
    UPDATE customers 
    SET account_number = 'TUR-ACC-' || EXTRACT(YEAR FROM NOW()) || '-IND-' || 
                         LPAD(id::TEXT, 5, '0')
    WHERE account_number IS NULL OR account_number = '';
    
    -- Now add UNIQUE and NOT NULL constraints
    ALTER TABLE customers ALTER COLUMN account_number SET NOT NULL;
    CREATE UNIQUE INDEX IF NOT EXISTS customers_account_number_key ON customers(account_number);
  ELSE
    -- If column exists but has NULL values, populate them
    UPDATE customers 
    SET account_number = 'TUR-ACC-' || EXTRACT(YEAR FROM NOW()) || '-IND-' || 
                         LPAD(id::TEXT, 5, '0')
    WHERE account_number IS NULL OR account_number = '';
    
    -- Ensure NOT NULL constraint
    ALTER TABLE customers ALTER COLUMN account_number SET NOT NULL;
    
    -- Ensure UNIQUE constraint exists
    IF NOT EXISTS (
      SELECT 1 FROM pg_indexes 
      WHERE tablename = 'customers' AND indexname = 'customers_account_number_key'
    ) THEN
      CREATE UNIQUE INDEX customers_account_number_key ON customers(account_number);
    END IF;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customers' AND column_name = 'discount_rate') THEN
    ALTER TABLE customers ADD COLUMN discount_rate NUMERIC(5, 2) DEFAULT 0.00;
  END IF;
  
  -- Status and Verification columns
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customers' AND column_name = 'registration_date') THEN
    ALTER TABLE customers ADD COLUMN registration_date TIMESTAMP DEFAULT NOW();
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customers' AND column_name = 'verification_status') THEN
    ALTER TABLE customers ADD COLUMN verification_status TEXT DEFAULT 'pending';
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customers' AND column_name = 'verification_date') THEN
    ALTER TABLE customers ADD COLUMN verification_date TIMESTAMP;
  END IF;
  
  -- Add verified_by column (with conditional foreign key if staff table exists)
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customers' AND column_name = 'verified_by') THEN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'staff') THEN
      ALTER TABLE customers ADD COLUMN verified_by INTEGER REFERENCES staff(id);
    ELSE
      ALTER TABLE customers ADD COLUMN verified_by INTEGER;
    END IF;
  END IF;
  
  -- Additional location-specific fields
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customers' AND column_name = 'language_preference') THEN
    ALTER TABLE customers ADD COLUMN language_preference TEXT DEFAULT 'en';
  END IF;
  
  -- Audit trail columns
  -- Add created_by column (with conditional foreign key if staff table exists)
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customers' AND column_name = 'created_by') THEN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'staff') THEN
      ALTER TABLE customers ADD COLUMN created_by INTEGER REFERENCES staff(id);
    ELSE
      ALTER TABLE customers ADD COLUMN created_by INTEGER;
    END IF;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customers' AND column_name = 'created_at') THEN
    ALTER TABLE customers ADD COLUMN created_at TIMESTAMP DEFAULT NOW();
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customers' AND column_name = 'updated_at') THEN
    ALTER TABLE customers ADD COLUMN updated_at TIMESTAMP DEFAULT NOW();
  END IF;
  
  RAISE NOTICE 'Customers table structure updated successfully';
END $$;

-- Step 2: Populate all zones with dummy customers
DO $$
DECLARE
  zone_rec RECORD;
  first_names TEXT[] := ARRAY[
    'John', 'Mary', 'Peter', 'Jane', 'James', 'Sarah', 'David', 'Grace',
    'Michael', 'Ruth', 'Joseph', 'Esther', 'Daniel', 'Faith', 'Paul', 'Hope',
    'Simon', 'Joy', 'Thomas', 'Mercy', 'Andrew', 'Peace', 'Mark', 'Charity',
    'Luke', 'Patience', 'Stephen', 'Priscilla', 'Philip', 'Naomi'
  ];
  last_names TEXT[] := ARRAY[
    'Kimani', 'Wambui', 'Otieno', 'Njeri', 'Ochieng', 'Achieng', 'Mwangi', 'Wanjiru',
    'Kipchoge', 'Chebet', 'Korir', 'Jepchirchir', 'Kiprotich', 'Kosgei', 'Mutai', 'Chepngetich',
    'Onyango', 'Akinyi', 'Omondi', 'Adhiambo', 'Atieno', 'Kipngetich', 'Jepkosgei', 'Kipruto',
    'Jepkemboi', 'Kipchumba', 'Chepkoech', 'Kiprotich', 'Kosgei', 'Mutai'
  ];
  sub_locations TEXT[] := ARRAY[
    'Katilu Center', 'Lopur', 'Korinyang', 'Lokapel', 'Kalemngorok',
    'Lokori Center', 'Gold Zone', 'Nachukui', 'Lowoarengak', 'Nadapal'
  ];
  wards TEXT[] := ARRAY[
    'Katilu Ward', 'Lokori Ward', 'Kakuma Ward', 'Lake Zone Ward', 'Lorugum Ward'
  ];
  customer_count INT;
  existing_count INT;
  i INT;
  first_name TEXT;
  last_name TEXT;
  national_id TEXT;
  phone TEXT;
  account_num TEXT;
  email_addr TEXT;
  lang_pref TEXT;
  cust_category TEXT;
  discount_rt NUMERIC;
  verif_status TEXT;
  zone_code TEXT;
  customer_code TEXT;
BEGIN
  RAISE NOTICE 'Starting customer population for all zones...';
  RAISE NOTICE '';
  
  -- Loop through all zones EXCEPT old zones (CBD, North, South, East, West)
  FOR zone_rec IN 
    SELECT id, name FROM zones 
    WHERE name NOT IN ('CBD Zone', 'North Zone', 'South Zone', 'East Zone', 'West Zone')
    ORDER BY id
  LOOP
    -- Check if zone already has customers
    SELECT COUNT(*) INTO existing_count 
    FROM customers 
    WHERE zone_id = zone_rec.id;
    
    IF existing_count > 0 THEN
      RAISE NOTICE 'Zone % (%) already has % customers. Skipping...', zone_rec.name, zone_rec.id, existing_count;
      CONTINUE;
    END IF;
    
    -- Generate 5-15 customers per zone
    customer_count := FLOOR(RANDOM() * 11) + 5;
    RAISE NOTICE 'Creating % customers for zone: % (%)', customer_count, zone_rec.name, zone_rec.id;
    
    FOR i IN 1..customer_count
    LOOP
      -- Generate random data
      first_name := first_names[1 + FLOOR(RANDOM() * array_length(first_names, 1))];
      last_name := last_names[1 + FLOOR(RANDOM() * array_length(last_names, 1))];
      national_id := LPAD(FLOOR(RANDOM() * 99999999)::TEXT, 8, '0');
      phone := '254' || LPAD(FLOOR(700 + RANDOM() * 100)::TEXT, 3, '0') || LPAD(FLOOR(RANDOM() * 9999999)::TEXT, 7, '0');
      
      -- Generate account number: TUR-ACC-YYYY-IND-ZZXXX
      zone_code := LPAD(zone_rec.id::TEXT, 2, '0');
      customer_code := LPAD(i::TEXT, 3, '0');
      account_num := 'TUR-ACC-' || EXTRACT(YEAR FROM NOW()) || '-IND-' || zone_code || customer_code;
      
      email_addr := LOWER(first_name) || '.' || LOWER(last_name) || '@example.com';
      lang_pref := CASE WHEN RANDOM() > 0.5 THEN 'en' ELSE 'sw' END;
      cust_category := CASE WHEN RANDOM() > 0.7 THEN 'commercial' ELSE 'domestic' END;
      discount_rt := CASE WHEN RANDOM() > 0.7 THEN (RANDOM() * 10)::NUMERIC(5,2) ELSE 0.00 END;
      verif_status := CASE WHEN RANDOM() > 0.3 THEN 'verified' ELSE 'pending' END;
      
      -- Insert customer
      BEGIN
        INSERT INTO customers (
          first_name, last_name, national_id, primary_phone, account_number,
          zone_id, physical_address, email,
          customer_type, customer_category,
          language_preference, discount_rate, verification_status,
          registration_date, created_at, updated_at
        )
        VALUES (
          first_name, last_name, national_id, phone, account_num,
          zone_rec.id, zone_rec.name || ' Area', email_addr,
          'individual', cust_category,
          lang_pref, discount_rt, verif_status,
          NOW(), NOW(), NOW()
        );
        
        RAISE NOTICE '  ✅ Created: % % (%)', first_name, last_name, account_num;
      EXCEPTION
        WHEN unique_violation THEN
          RAISE NOTICE '  ⚠️  Skipping duplicate: % %', first_name, last_name;
        WHEN OTHERS THEN
          RAISE NOTICE '  ❌ Error creating customer: %', SQLERRM;
      END;
    END LOOP;
    
    RAISE NOTICE '';
  END LOOP;
  
  -- Summary
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '=== POPULATION SUMMARY ===';
  RAISE NOTICE '========================================';
  
  FOR zone_rec IN 
    SELECT id, name FROM zones 
    WHERE name NOT IN ('CBD Zone', 'North Zone', 'South Zone', 'East Zone', 'West Zone')
    ORDER BY id
  LOOP
    SELECT COUNT(*) INTO customer_count 
    FROM customers 
    WHERE zone_id = zone_rec.id;
    RAISE NOTICE '  %: % customers', zone_rec.name, customer_count;
  END LOOP;
  
  SELECT COUNT(*) INTO customer_count FROM customers;
  RAISE NOTICE '';
  RAISE NOTICE 'Total customers in database: %', customer_count;
  RAISE NOTICE '========================================';
END $$;

-- Verify the customers table structure
SELECT 
  column_name, 
  data_type, 
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_name = 'customers' 
ORDER BY ordinal_position;

