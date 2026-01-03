-- Fill all null values in customers table
-- Ensures national_id is 8 digits
-- Fills missing data with appropriate defaults

DO $$
DECLARE
  updated_count INT := 0;
  customer_rec RECORD;
  new_national_id TEXT;
  new_account_num TEXT;
  new_phone TEXT;
  new_email TEXT;
  counter INT := 0;
BEGIN
  RAISE NOTICE '========================================';
  RAISE NOTICE '=== FILLING NULL VALUES IN CUSTOMERS ===';
  RAISE NOTICE '========================================';
  RAISE NOTICE '';
  
  -- Update customers with null or invalid values
  FOR customer_rec IN 
    SELECT id, first_name, last_name, national_id, primary_phone, account_number, email, zone_id
    FROM customers
    ORDER BY id
  LOOP
    counter := counter + 1;
    updated_count := 0;
    
    -- Fix national_id: ensure 8 digits
    IF customer_rec.national_id IS NULL OR LENGTH(TRIM(customer_rec.national_id)) = 0 OR LENGTH(TRIM(customer_rec.national_id)) != 8 THEN
      -- Generate 8-digit national ID
      new_national_id := LPAD(FLOOR(RANDOM() * 99999999)::TEXT, 8, '0');
      
      -- Ensure uniqueness
      WHILE EXISTS(SELECT 1 FROM customers WHERE national_id = new_national_id AND id != customer_rec.id)
      LOOP
        new_national_id := LPAD(FLOOR(RANDOM() * 99999999)::TEXT, 8, '0');
      END LOOP;
      
      UPDATE customers 
      SET national_id = new_national_id
      WHERE id = customer_rec.id AND (national_id IS NULL OR LENGTH(TRIM(national_id)) = 0 OR LENGTH(TRIM(national_id)) != 8);
      
      IF FOUND THEN
        updated_count := updated_count + 1;
        RAISE NOTICE '  Customer %: Fixed national_id to %', customer_rec.id, new_national_id;
      END IF;
    END IF;
    
    -- Fix primary_phone: ensure it starts with 254 and is valid
    IF customer_rec.primary_phone IS NULL OR LENGTH(TRIM(customer_rec.primary_phone)) = 0 THEN
      new_phone := '254' || LPAD(FLOOR(700 + RANDOM() * 100)::TEXT, 3, '0') || LPAD(FLOOR(RANDOM() * 9999999)::TEXT, 7, '0');
      
      -- Ensure uniqueness
      WHILE EXISTS(SELECT 1 FROM customers WHERE primary_phone = new_phone AND id != customer_rec.id)
      LOOP
        new_phone := '254' || LPAD(FLOOR(700 + RANDOM() * 100)::TEXT, 3, '0') || LPAD(FLOOR(RANDOM() * 9999999)::TEXT, 7, '0');
      END LOOP;
      
      UPDATE customers 
      SET primary_phone = new_phone
      WHERE id = customer_rec.id AND (primary_phone IS NULL OR LENGTH(TRIM(primary_phone)) = 0);
      
      IF FOUND THEN
        updated_count := updated_count + 1;
        RAISE NOTICE '  Customer %: Fixed primary_phone to %', customer_rec.id, new_phone;
      END IF;
    END IF;
    
    -- Fix account_number: ensure it exists and is unique
    IF customer_rec.account_number IS NULL OR LENGTH(TRIM(customer_rec.account_number)) = 0 THEN
      new_account_num := 'TUR-ACC-' || EXTRACT(YEAR FROM NOW()) || '-IND-' || LPAD(customer_rec.id::TEXT, 6, '0');
      
      -- Ensure uniqueness
      WHILE EXISTS(SELECT 1 FROM customers WHERE account_number = new_account_num AND id != customer_rec.id)
      LOOP
        new_account_num := 'TUR-ACC-' || EXTRACT(YEAR FROM NOW()) || '-IND-' || LPAD((customer_rec.id + FLOOR(RANDOM() * 1000))::TEXT, 6, '0');
      END LOOP;
      
      UPDATE customers 
      SET account_number = new_account_num
      WHERE id = customer_rec.id AND (account_number IS NULL OR LENGTH(TRIM(account_number)) = 0);
      
      IF FOUND THEN
        updated_count := updated_count + 1;
        RAISE NOTICE '  Customer %: Fixed account_number to %', customer_rec.id, new_account_num;
      END IF;
    END IF;
    
    -- Fix email: generate if missing
    IF customer_rec.email IS NULL OR LENGTH(TRIM(customer_rec.email)) = 0 THEN
      new_email := LOWER(COALESCE(customer_rec.first_name, 'customer')) || '.' || 
                   LOWER(COALESCE(customer_rec.last_name, 'user')) || '.' || 
                   customer_rec.id::TEXT || '@example.com';
      
      UPDATE customers 
      SET email = new_email
      WHERE id = customer_rec.id AND (email IS NULL OR LENGTH(TRIM(email)) = 0);
      
      IF FOUND THEN
        updated_count := updated_count + 1;
      END IF;
    END IF;
    
    -- Fix physical_address if null
    IF EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'customers' AND column_name = 'physical_address') THEN
      UPDATE customers 
      SET physical_address = COALESCE(
        (SELECT name FROM zones WHERE id = customer_rec.zone_id),
        'Turkana County'
      ) || ' Area'
      WHERE id = customer_rec.id 
      AND (physical_address IS NULL OR LENGTH(TRIM(physical_address)) = 0);
      
      IF FOUND THEN
        updated_count := updated_count + 1;
      END IF;
    END IF;
    
    -- Fix customer_type if null
    IF EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'customers' AND column_name = 'customer_type') THEN
      UPDATE customers 
      SET customer_type = 'individual'
      WHERE id = customer_rec.id AND customer_type IS NULL;
      
      IF FOUND THEN
        updated_count := updated_count + 1;
      END IF;
    END IF;
    
    -- Fix customer_category if null
    IF EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'customers' AND column_name = 'customer_category') THEN
      UPDATE customers 
      SET customer_category = 'domestic'
      WHERE id = customer_rec.id AND customer_category IS NULL;
      
      IF FOUND THEN
        updated_count := updated_count + 1;
      END IF;
    END IF;
    
    -- Fix language_preference if null
    IF EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'customers' AND column_name = 'language_preference') THEN
      UPDATE customers 
      SET language_preference = 'en'
      WHERE id = customer_rec.id AND language_preference IS NULL;
      
      IF FOUND THEN
        updated_count := updated_count + 1;
      END IF;
    END IF;
    
    -- Fix discount_rate if null
    IF EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'customers' AND column_name = 'discount_rate') THEN
      UPDATE customers 
      SET discount_rate = 0.00
      WHERE id = customer_rec.id AND discount_rate IS NULL;
      
      IF FOUND THEN
        updated_count := updated_count + 1;
      END IF;
    END IF;
    
    -- Fix verification_status if null
    IF EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'customers' AND column_name = 'verification_status') THEN
      UPDATE customers 
      SET verification_status = 'pending'
      WHERE id = customer_rec.id AND verification_status IS NULL;
      
      IF FOUND THEN
        updated_count := updated_count + 1;
      END IF;
    END IF;
    
    -- Fix registration_date if null
    IF EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'customers' AND column_name = 'registration_date') THEN
      UPDATE customers 
      SET registration_date = COALESCE(created_at, NOW())
      WHERE id = customer_rec.id AND registration_date IS NULL;
      
      IF FOUND THEN
        updated_count := updated_count + 1;
      END IF;
    END IF;
    
    -- Fix created_at if null
    IF EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'customers' AND column_name = 'created_at') THEN
      UPDATE customers 
      SET created_at = NOW()
      WHERE id = customer_rec.id AND created_at IS NULL;
      
      IF FOUND THEN
        updated_count := updated_count + 1;
      END IF;
    END IF;
    
    -- Fix updated_at if null
    IF EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'customers' AND column_name = 'updated_at') THEN
      UPDATE customers 
      SET updated_at = NOW()
      WHERE id = customer_rec.id AND updated_at IS NULL;
      
      IF FOUND THEN
        updated_count := updated_count + 1;
      END IF;
    END IF;
    
    IF updated_count > 0 AND counter <= 10 THEN
      RAISE NOTICE 'Customer %: Updated % fields', customer_rec.id, updated_count;
    END IF;
  END LOOP;
  
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '=== SUMMARY ===';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Processed % customers', counter;
  
  -- Show remaining nulls
  RAISE NOTICE '';
  RAISE NOTICE 'Checking for remaining null values...';
  
  SELECT COUNT(*) INTO counter FROM customers WHERE national_id IS NULL OR LENGTH(TRIM(national_id)) != 8;
  IF counter > 0 THEN
    RAISE NOTICE '  ⚠️  % customers still have invalid national_id', counter;
  ELSE
    RAISE NOTICE '  ✅ All national_id values are 8 digits';
  END IF;
  
  SELECT COUNT(*) INTO counter FROM customers WHERE primary_phone IS NULL OR LENGTH(TRIM(primary_phone)) = 0;
  IF counter > 0 THEN
    RAISE NOTICE '  ⚠️  % customers still have null primary_phone', counter;
  ELSE
    RAISE NOTICE '  ✅ All primary_phone values are filled';
  END IF;
  
  SELECT COUNT(*) INTO counter FROM customers WHERE account_number IS NULL OR LENGTH(TRIM(account_number)) = 0;
  IF counter > 0 THEN
    RAISE NOTICE '  ⚠️  % customers still have null account_number', counter;
  ELSE
    RAISE NOTICE '  ✅ All account_number values are filled';
  END IF;
  
  RAISE NOTICE '========================================';
END $$;

-- Verify all national IDs are 8 digits
SELECT 
  '=== VERIFICATION: NATIONAL ID FORMAT ===' as step;

SELECT 
  COUNT(*) as total_customers,
  COUNT(CASE WHEN national_id IS NULL THEN 1 END) as null_national_id,
  COUNT(CASE WHEN national_id IS NOT NULL AND LENGTH(TRIM(national_id)) != 8 THEN 1 END) as invalid_length,
  COUNT(CASE WHEN national_id IS NOT NULL AND LENGTH(TRIM(national_id)) = 8 THEN 1 END) as valid_8_digit
FROM customers;

-- Show sample of national IDs
SELECT 
  '=== SAMPLE NATIONAL IDs ===' as step;

SELECT 
  id,
  first_name,
  last_name,
  national_id,
  LENGTH(TRIM(national_id)) as id_length
FROM customers
ORDER BY id
LIMIT 10;

-- Check for null values in key columns
SELECT 
  '=== NULL VALUES CHECK ===' as step;

SELECT 
  COUNT(*) as total,
  COUNT(CASE WHEN national_id IS NULL THEN 1 END) as null_national_id,
  COUNT(CASE WHEN primary_phone IS NULL THEN 1 END) as null_phone,
  COUNT(CASE WHEN account_number IS NULL THEN 1 END) as null_account,
  COUNT(CASE WHEN email IS NULL THEN 1 END) as null_email,
  COUNT(CASE WHEN customer_type IS NULL THEN 1 END) as null_type,
  COUNT(CASE WHEN customer_category IS NULL THEN 1 END) as null_category,
  COUNT(CASE WHEN language_preference IS NULL THEN 1 END) as null_language,
  COUNT(CASE WHEN verification_status IS NULL THEN 1 END) as null_status
FROM customers;

