-- Simple direct population for zones 6 to 15
-- This script will definitely create customers

-- First, verify zones 6-15 exist
SELECT 
  '=== VERIFYING ZONES 6-15 ===' as step;

SELECT 
  id,
  name,
  scheme_id,
  (SELECT name FROM schemes WHERE id = zones.scheme_id) as scheme_name
FROM zones
WHERE id BETWEEN 6 AND 15
ORDER BY id;

-- Now populate each zone with 10 customers
DO $$
DECLARE
  zone_id_val INT;
  zone_name_val TEXT;
  i INT;
  first_name TEXT;
  last_name TEXT;
  national_id TEXT;
  phone TEXT;
  account_num TEXT;
  email_addr TEXT;
  created_count INT;
  error_count INT;
  first_names TEXT[] := ARRAY['John', 'Mary', 'Peter', 'Jane', 'James', 'Sarah', 'David', 'Grace', 'Michael', 'Ruth', 'Joseph', 'Esther', 'Daniel', 'Faith', 'Paul', 'Hope', 'Simon', 'Joy', 'Thomas', 'Mercy'];
  last_names TEXT[] := ARRAY['Kimani', 'Wambui', 'Otieno', 'Njeri', 'Ochieng', 'Achieng', 'Mwangi', 'Wanjiru', 'Kipchoge', 'Chebet', 'Korir', 'Jepchirchir', 'Kiprotich', 'Kosgei', 'Mutai', 'Chepngetich', 'Onyango', 'Akinyi', 'Omondi', 'Adhiambo'];
BEGIN
  RAISE NOTICE 'Starting population for zones 6-15...';
  RAISE NOTICE '';
  
  -- Loop through each zone ID from 6 to 15
  FOR zone_id_val IN 6..15
  LOOP
    -- Check if zone exists
    SELECT name INTO zone_name_val FROM zones WHERE id = zone_id_val;
    
    IF zone_name_val IS NULL THEN
      RAISE NOTICE 'Zone ID % does not exist. Skipping...', zone_id_val;
      CONTINUE;
    END IF;
    
    -- Check current count
    SELECT COUNT(*) INTO created_count FROM customers WHERE zone_id = zone_id_val;
    
    IF created_count >= 10 THEN
      RAISE NOTICE 'Zone % (%) already has % customers. Skipping...', zone_id_val, zone_name_val, created_count;
      CONTINUE;
    END IF;
    
    RAISE NOTICE 'Processing Zone %: % (Current: % customers)', zone_id_val, zone_name_val, created_count;
    error_count := 0;
    created_count := 0;
    
    -- Create 10 customers for this zone
    FOR i IN 1..10
    LOOP
      first_name := first_names[1 + FLOOR(RANDOM() * array_length(first_names, 1))];
      last_name := last_names[1 + FLOOR(RANDOM() * array_length(last_names, 1))];
      national_id := LPAD(FLOOR(RANDOM() * 99999999)::TEXT, 8, '0');
      phone := '254' || LPAD(FLOOR(700 + RANDOM() * 100)::TEXT, 3, '0') || LPAD(FLOOR(RANDOM() * 9999999)::TEXT, 7, '0');
      account_num := 'TUR-ACC-' || EXTRACT(YEAR FROM NOW()) || '-IND-' || LPAD(zone_id_val::TEXT, 2, '0') || LPAD(i::TEXT, 3, '0');
      email_addr := LOWER(first_name) || '.' || LOWER(last_name) || '.' || zone_id_val::TEXT || '.' || i::TEXT || '@example.com';
      
      BEGIN
        INSERT INTO customers (
          first_name, last_name, national_id, primary_phone, account_number,
          zone_id, physical_address, email,
          customer_type, customer_category,
          language_preference, discount_rate, verification_status,
          registration_date, created_at, updated_at
        )
        VALUES (
          first_name, 
          last_name, 
          national_id, 
          phone, 
          account_num,
          zone_id_val,
          zone_name_val || ' Area',
          email_addr,
          'individual',
          CASE WHEN RANDOM() > 0.7 THEN 'commercial' ELSE 'domestic' END,
          CASE WHEN RANDOM() > 0.5 THEN 'en' ELSE 'sw' END,
          CASE WHEN RANDOM() > 0.7 THEN (RANDOM() * 10)::NUMERIC(5,2) ELSE 0.00 END,
          CASE WHEN RANDOM() > 0.3 THEN 'verified' ELSE 'pending' END,
          NOW(),
          NOW(),
          NOW()
        );
        
        created_count := created_count + 1;
        
        IF i <= 3 THEN
          RAISE NOTICE '  ✅ Created: % % (zone_id: %)', first_name, last_name, zone_id_val;
        END IF;
      EXCEPTION
        WHEN OTHERS THEN
          error_count := error_count + 1;
          RAISE NOTICE '  ❌ Error creating customer %: %', i, SQLERRM;
      END;
    END LOOP;
    
    RAISE NOTICE '  Zone %: % customers created, % errors', zone_id_val, created_count, error_count;
    RAISE NOTICE '';
  END LOOP;
  
  -- Final summary
  RAISE NOTICE '========================================';
  RAISE NOTICE '=== FINAL SUMMARY ===';
  RAISE NOTICE '========================================';
  
  FOR zone_id_val IN 6..15
  LOOP
    SELECT name INTO zone_name_val FROM zones WHERE id = zone_id_val;
    IF zone_name_val IS NOT NULL THEN
      SELECT COUNT(*) INTO created_count FROM customers WHERE zone_id = zone_id_val;
      RAISE NOTICE 'Zone % (%): % customers', zone_id_val, zone_name_val, created_count;
    END IF;
  END LOOP;
  
  RAISE NOTICE '========================================';
END $$;

-- Verify results
SELECT 
  '=== VERIFICATION ===' as step;

SELECT 
  z.id as zone_id,
  z.name as zone_name,
  COUNT(c.id) as customer_count
FROM zones z
LEFT JOIN customers c ON c.zone_id = z.id
WHERE z.id BETWEEN 6 AND 15
GROUP BY z.id, z.name
ORDER BY z.id;

