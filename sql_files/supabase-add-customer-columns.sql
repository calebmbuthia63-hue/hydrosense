-- Add missing columns to customers table if they don't exist

-- Add zone_id column if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'customers' AND column_name = 'zone_id'
  ) THEN
    ALTER TABLE customers ADD COLUMN zone_id INTEGER REFERENCES zones(id);
  END IF;
END $$;

-- Add national_id column if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'customers' AND column_name = 'national_id'
  ) THEN
    ALTER TABLE customers ADD COLUMN national_id TEXT UNIQUE;
  END IF;
END $$;

-- Add other optional columns if they don't exist
DO $$ 
BEGIN
  -- sub_location
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'customers' AND column_name = 'sub_location'
  ) THEN
    ALTER TABLE customers ADD COLUMN sub_location TEXT;
  END IF;
  
  -- ward
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'customers' AND column_name = 'ward'
  ) THEN
    ALTER TABLE customers ADD COLUMN ward TEXT;
  END IF;
  
  -- physical_address
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'customers' AND column_name = 'physical_address'
  ) THEN
    ALTER TABLE customers ADD COLUMN physical_address TEXT;
  END IF;
  
  -- email
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'customers' AND column_name = 'email'
  ) THEN
    ALTER TABLE customers ADD COLUMN email TEXT;
  END IF;
  
  -- language_preference
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'customers' AND column_name = 'language_preference'
  ) THEN
    ALTER TABLE customers ADD COLUMN language_preference TEXT DEFAULT 'en';
  END IF;
  
  -- is_nomadic
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'customers' AND column_name = 'is_nomadic'
  ) THEN
    ALTER TABLE customers ADD COLUMN is_nomadic BOOLEAN DEFAULT false;
  END IF;
  
  -- water_source_preference
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'customers' AND column_name = 'water_source_preference'
  ) THEN
    ALTER TABLE customers ADD COLUMN water_source_preference TEXT;
  END IF;
  
  -- credit_limit
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'customers' AND column_name = 'credit_limit'
  ) THEN
    ALTER TABLE customers ADD COLUMN credit_limit NUMERIC(10, 2) DEFAULT 0.00;
  END IF;
  
  -- discount_rate
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'customers' AND column_name = 'discount_rate'
  ) THEN
    ALTER TABLE customers ADD COLUMN discount_rate NUMERIC(5, 2) DEFAULT 0.00;
  END IF;
  
  -- is_subsidy_eligible
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'customers' AND column_name = 'is_subsidy_eligible'
  ) THEN
    ALTER TABLE customers ADD COLUMN is_subsidy_eligible BOOLEAN DEFAULT false;
  END IF;
  
  -- verification_status
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'customers' AND column_name = 'verification_status'
  ) THEN
    ALTER TABLE customers ADD COLUMN verification_status TEXT DEFAULT 'pending';
  END IF;
END $$;

-- Verify columns were added
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'customers' 
ORDER BY ordinal_position;

