-- Populate customers table to have exactly 80 customers total
-- Distributes customers across zones 6-15

DO $$
DECLARE
  current_count INT;
  target_count INT := 80;
  needed_count INT;
  zone_id_val INT;
  zone_name_val TEXT;
  zones_array INT[];
  customers_per_zone INT;
  remaining_customers INT;
  i INT;
  j INT;
  k INT;
  first_name TEXT;
  last_name TEXT;
  national_id TEXT;
  phone TEXT;
  account_num TEXT;
  email_addr TEXT;
  created_count INT := 0;
  error_count INT := 0;
  first_names TEXT[] := ARRAY[
    'John', 'Mary', 'Peter', 'Jane', 'James', 'Sarah', 'David', 'Grace',
    'Michael', 'Ruth', 'Joseph', 'Esther', 'Daniel', 'Faith', 'Paul', 'Hope',
    'Simon', 'Joy', 'Thomas', 'Mercy', 'Andrew', 'Peace', 'Mark', 'Charity',
    'Luke', 'Patience', 'Stephen', 'Priscilla', 'Philip', 'Naomi', 'Esther',
    'Rebecca', 'Hannah', 'Samuel', 'Joshua', 'Caleb', 'Miriam', 'Deborah',
    'Abigail', 'Solomon', 'Nathan', 'Elijah', 'Elisha', 'Isaiah', 'Jeremiah',
    'Noah', 'Adam', 'Eve', 'Rachel', 'Leah', 'Jacob', 'Isaac', 'Abraham'
  ];
  last_names TEXT[] := ARRAY[
    'Kimani', 'Wambui', 'Otieno', 'Njeri', 'Ochieng', 'Achieng', 'Mwangi', 'Wanjiru',
    'Kipchoge', 'Chebet', 'Korir', 'Jepchirchir', 'Kiprotich', 'Kosgei', 'Mutai', 'Chepngetich',
    'Onyango', 'Akinyi', 'Omondi', 'Adhiambo', 'Atieno', 'Kipngetich', 'Jepkosgei', 'Kipruto',
    'Jepkemboi', 'Kipchumba', 'Chepkoech', 'Kiprotich', 'Kosgei', 'Mutai', 'Kipkorir',
    'Kipkemoi', 'Kipruto', 'Kipchirchir', 'Kipngeno', 'Kipkosgei', 'Kiprotich', 'Kipchoge',
    'Kipngetich', 'Kipkemoi', 'Kipruto', 'Kipchirchir', 'Kipngeno', 'Kipkosgei', 'Kipchoge',
    'Kipngetich', 'Kipkemoi', 'Kipruto', 'Kipchirchir', 'Kipngeno', 'Kipkosgei', 'Kipchoge'
  ];
BEGIN
  RAISE NOTICE '========================================';
  RAISE NOTICE '=== POPULATE TO 80 CUSTOMERS TOTAL ===';
  RAISE NOTICE '========================================';
  RAISE NOTICE '';
  
  -- Check current customer count
  SELECT COUNT(*) INTO current_count FROM customers;
  RAISE NOTICE 'Current customers in database: %', current_count;
  
  IF current_count >= target_count THEN
    RAISE NOTICE 'Already have % customers (>= %). No action needed.', current_count, target_count;
    RETURN;
  END IF;
  
  needed_count := target_count - current_count;
  RAISE NOTICE 'Need to create % more customers to reach % total', needed_count, target_count;
  RAISE NOTICE '';
  
  -- Get available zones (6-15)
  SELECT ARRAY_AGG(id ORDER BY id) INTO zones_array
  FROM zones
  WHERE id BETWEEN 6 AND 15;
  
  IF zones_array IS NULL OR array_length(zones_array, 1) = 0 THEN
    RAISE NOTICE 'No zones found with IDs 6-15. Creating customers without zone assignment...';
    -- Create customers without zone_id
    FOR i IN 1..needed_count
    LOOP
      first_name := first_names[1 + FLOOR(RANDOM() * array_length(first_names, 1))];
      last_name := last_names[1 + FLOOR(RANDOM() * array_length(last_names, 1))];
      -- Generate 8-digit national ID (ensure exactly 8 digits)
        -- Generate 8-digit national ID (ensure exactly 8 digits)
        national_id := LPAD(FLOOR(RANDOM() * 99999999)::TEXT, 8, '0');
        -- Ensure it's exactly 8 digits (not starting with 0 if random gives 0)
        IF national_id = '00000000' THEN
          national_id := '10000000';
        END IF;
      -- Ensure it's exactly 8 digits (not starting with 0 if random gives 0)
      IF national_id = '00000000' THEN
        national_id := '10000000';
      END IF;
      phone := '254' || LPAD(FLOOR(700 + RANDOM() * 100)::TEXT, 3, '0') || LPAD(FLOOR(RANDOM() * 9999999)::TEXT, 7, '0');
      account_num := 'TUR-ACC-' || EXTRACT(YEAR FROM NOW()) || '-IND-' || LPAD((current_count + i)::TEXT, 6, '0');
      email_addr := LOWER(first_name) || '.' || LOWER(last_name) || '.' || (current_count + i)::TEXT || '@example.com';
      
      BEGIN
        INSERT INTO customers (
          first_name, last_name, national_id, primary_phone, account_number,
          physical_address, email,
          customer_type, customer_category,
          language_preference, discount_rate, verification_status,
          registration_date, created_at, updated_at
        )
        VALUES (
          first_name, last_name, national_id, phone, account_num,
          'Turkana County', email_addr,
          'individual',
          CASE WHEN RANDOM() > 0.7 THEN 'commercial' ELSE 'domestic' END,
          CASE WHEN RANDOM() > 0.5 THEN 'en' ELSE 'sw' END,
          CASE WHEN RANDOM() > 0.7 THEN (RANDOM() * 10)::NUMERIC(5,2) ELSE 0.00 END,
          CASE WHEN RANDOM() > 0.3 THEN 'verified' ELSE 'pending' END,
          NOW(), NOW(), NOW()
        );
        created_count := created_count + 1;
      EXCEPTION
        WHEN OTHERS THEN
          error_count := error_count + 1;
          RAISE NOTICE '  ❌ Error: %', SQLERRM;
      END;
    END LOOP;
  ELSE
    RAISE NOTICE 'Found % zones to distribute customers across', array_length(zones_array, 1);
    
    -- Distribute customers across zones
    customers_per_zone := needed_count / array_length(zones_array, 1);
    remaining_customers := needed_count % array_length(zones_array, 1);
    
    RAISE NOTICE 'Distributing: % customers per zone, % extra', customers_per_zone, remaining_customers;
    RAISE NOTICE '';
    
    -- Create customers for each zone
    FOR j IN 1..array_length(zones_array, 1)
    LOOP
      zone_id_val := zones_array[j];
      SELECT name INTO zone_name_val FROM zones WHERE id = zone_id_val;
      
      -- Calculate how many for this zone
      IF j <= remaining_customers THEN
        i := customers_per_zone + 1;
      ELSE
        i := customers_per_zone;
      END IF;
      
      RAISE NOTICE 'Creating % customers for Zone % (%)', i, zone_id_val, zone_name_val;
      
      FOR k IN 1..i
      LOOP
        first_name := first_names[1 + FLOOR(RANDOM() * array_length(first_names, 1))];
        last_name := last_names[1 + FLOOR(RANDOM() * array_length(last_names, 1))];
        -- Generate 8-digit national ID (ensure exactly 8 digits)
        -- Generate 8-digit national ID (ensure exactly 8 digits)
        national_id := LPAD(FLOOR(RANDOM() * 99999999)::TEXT, 8, '0');
        -- Ensure it's exactly 8 digits (not starting with 0 if random gives 0)
        IF national_id = '00000000' THEN
          national_id := '10000000';
        END IF;
      -- Ensure it's exactly 8 digits (not starting with 0 if random gives 0)
      IF national_id = '00000000' THEN
        national_id := '10000000';
      END IF;
        phone := '254' || LPAD(FLOOR(700 + RANDOM() * 100)::TEXT, 3, '0') || LPAD(FLOOR(RANDOM() * 9999999)::TEXT, 7, '0');
        account_num := 'TUR-ACC-' || EXTRACT(YEAR FROM NOW()) || '-IND-' || LPAD(zone_id_val::TEXT, 2, '0') || LPAD((current_count + created_count + k)::TEXT, 4, '0');
        email_addr := LOWER(first_name) || '.' || LOWER(last_name) || '.' || zone_id_val::TEXT || '.' || k::TEXT || '@example.com';
        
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
            zone_id_val,
            COALESCE(zone_name_val, 'Turkana County') || ' Area',
            email_addr,
            'individual',
            CASE WHEN RANDOM() > 0.7 THEN 'commercial' ELSE 'domestic' END,
            CASE WHEN RANDOM() > 0.5 THEN 'en' ELSE 'sw' END,
            CASE WHEN RANDOM() > 0.7 THEN (RANDOM() * 10)::NUMERIC(5,2) ELSE 0.00 END,
            CASE WHEN RANDOM() > 0.3 THEN 'verified' ELSE 'pending' END,
            NOW(), NOW(), NOW()
          );
          created_count := created_count + 1;
        EXCEPTION
          WHEN OTHERS THEN
            error_count := error_count + 1;
            RAISE NOTICE '    ❌ Error: %', SQLERRM;
        END;
      END LOOP;
      
      RAISE NOTICE '  ✓ Zone %: % customers created', zone_id_val, i;
    END LOOP;
  END IF;
  
  -- Final Summary
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '=== FINAL SUMMARY ===';
  RAISE NOTICE '========================================';
  
  SELECT COUNT(*) INTO current_count FROM customers;
  RAISE NOTICE 'Total customers created: %', created_count;
  RAISE NOTICE 'Total errors: %', error_count;
  RAISE NOTICE 'Final customer count: % (target: %)', current_count, target_count;
  RAISE NOTICE '';
  
  -- Show distribution by zone
  RAISE NOTICE 'Customer distribution by zone:';
  FOR zone_id_val IN 6..15
  LOOP
    SELECT COUNT(*) INTO i FROM customers WHERE zone_id = zone_id_val;
    IF i > 0 THEN
      SELECT name INTO zone_name_val FROM zones WHERE id = zone_id_val;
      RAISE NOTICE '  Zone % (%): % customers', zone_id_val, COALESCE(zone_name_val, 'Unknown'), i;
    END IF;
  END LOOP;
  
  -- Count customers without zone
  SELECT COUNT(*) INTO i FROM customers WHERE zone_id IS NULL;
  IF i > 0 THEN
    RAISE NOTICE '  No zone assigned: % customers', i;
  END IF;
  
  RAISE NOTICE '========================================';
END $$;

-- Verify final count
SELECT 
  '=== VERIFICATION ===' as step;

SELECT 
  COUNT(*) as total_customers,
  COUNT(DISTINCT zone_id) as zones_with_customers,
  COUNT(CASE WHEN zone_id IS NULL THEN 1 END) as customers_without_zone
FROM customers;

-- Show customers by zone
SELECT 
  COALESCE(z.name, 'No Zone') as zone_name,
  COUNT(c.id) as customer_count
FROM customers c
LEFT JOIN zones z ON c.zone_id = z.id
GROUP BY z.name
ORDER BY customer_count DESC;

