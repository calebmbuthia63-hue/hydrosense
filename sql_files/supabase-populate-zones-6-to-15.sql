-- Populate customers for zones 6 to 15
-- Each zone will have at least 10 customers

DO $$
DECLARE
  zone_rec RECORD;
  first_names TEXT[] := ARRAY[
    'John', 'Mary', 'Peter', 'Jane', 'James', 'Sarah', 'David', 'Grace',
    'Michael', 'Ruth', 'Joseph', 'Esther', 'Daniel', 'Faith', 'Paul', 'Hope',
    'Simon', 'Joy', 'Thomas', 'Mercy', 'Andrew', 'Peace', 'Mark', 'Charity',
    'Luke', 'Patience', 'Stephen', 'Priscilla', 'Philip', 'Naomi', 'Esther',
    'Rebecca', 'Hannah', 'Samuel', 'Joshua', 'Caleb', 'Miriam', 'Deborah',
    'Abigail', 'Solomon', 'Nathan', 'Elijah', 'Elisha', 'Isaiah', 'Jeremiah'
  ];
  last_names TEXT[] := ARRAY[
    'Kimani', 'Wambui', 'Otieno', 'Njeri', 'Ochieng', 'Achieng', 'Mwangi', 'Wanjiru',
    'Kipchoge', 'Chebet', 'Korir', 'Jepchirchir', 'Kiprotich', 'Kosgei', 'Mutai', 'Chepngetich',
    'Onyango', 'Akinyi', 'Omondi', 'Adhiambo', 'Atieno', 'Kipngetich', 'Jepkosgei', 'Kipruto',
    'Jepkemboi', 'Kipchumba', 'Chepkoech', 'Kiprotich', 'Kosgei', 'Mutai', 'Kipkorir',
    'Kipkemoi', 'Kipruto', 'Kipchirchir', 'Kipngeno', 'Kipkosgei', 'Kiprotich', 'Kipchoge',
    'Kipngetich', 'Kipkemoi', 'Kipruto', 'Kipchirchir', 'Kipngeno', 'Kipkosgei'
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
  total_created INT := 0;
  total_errors INT := 0;
  success_count INT;
  zone_exists BOOLEAN;
BEGIN
  RAISE NOTICE '========================================';
  RAISE NOTICE '=== POPULATE ZONES 6 TO 15 ===';
  RAISE NOTICE '========================================';
  RAISE NOTICE '';
  
  -- Loop through zones 6 to 15
  FOR zone_rec IN 
    SELECT z.id, z.name, s.name as scheme_name
    FROM zones z
    LEFT JOIN schemes s ON z.scheme_id = s.id
    WHERE z.id BETWEEN 6 AND 15
    ORDER BY z.id
  LOOP
    -- Verify zone exists
    SELECT EXISTS(SELECT 1 FROM zones WHERE id = zone_rec.id) INTO zone_exists;
    
    IF NOT zone_exists THEN
      RAISE NOTICE 'Zone ID % does not exist. Skipping...', zone_rec.id;
      CONTINUE;
    END IF;
    
    -- Check current customer count
    SELECT COUNT(*) INTO existing_count 
    FROM customers 
    WHERE zone_id = zone_rec.id;
    
    RAISE NOTICE 'Processing Zone ID %: % (Scheme: %)', 
      zone_rec.id, zone_rec.name, COALESCE(zone_rec.scheme_name, 'No Scheme');
    RAISE NOTICE '  Current customers: %', existing_count;
    
    -- Calculate how many customers to add (ensure at least 10 total)
    IF existing_count >= 10 THEN
      RAISE NOTICE '  Zone already has % customers (>= 10). Skipping...', existing_count;
      CONTINUE;
    END IF;
    
    customer_count := 10 - existing_count; -- Add enough to reach 10
    IF customer_count < 10 THEN
      customer_count := 10; -- Always add at least 10
    END IF;
    
    RAISE NOTICE '  Adding % customers to reach at least 10...', customer_count;
    success_count := 0;
    
    FOR i IN 1..customer_count
    LOOP
      -- Generate unique data
      first_name := first_names[1 + FLOOR(RANDOM() * array_length(first_names, 1))];
      last_name := last_names[1 + FLOOR(RANDOM() * array_length(last_names, 1))];
      national_id := LPAD(FLOOR(RANDOM() * 99999999)::TEXT, 8, '0');
      phone := '254' || LPAD(FLOOR(700 + RANDOM() * 100)::TEXT, 3, '0') || LPAD(FLOOR(RANDOM() * 9999999)::TEXT, 7, '0');
      
      -- Generate unique account number with zone and sequence
      zone_code := LPAD(zone_rec.id::TEXT, 2, '0');
      customer_code := LPAD((existing_count + i)::TEXT, 3, '0');
      account_num := 'TUR-ACC-' || EXTRACT(YEAR FROM NOW()) || '-IND-' || zone_code || customer_code;
      
      email_addr := LOWER(first_name) || '.' || LOWER(last_name) || '.' || zone_rec.id::TEXT || '.' || i::TEXT || '@example.com';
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
        
        total_created := total_created + 1;
        success_count := success_count + 1;
        
        IF i <= 3 THEN
          RAISE NOTICE '    ✅ [%/%] Created: % % (%)', 
            i, customer_count, first_name, last_name, account_num;
        END IF;
      EXCEPTION
        WHEN unique_violation THEN
          total_errors := total_errors + 1;
          -- Try with different account number
          account_num := 'TUR-ACC-' || EXTRACT(YEAR FROM NOW()) || '-IND-' || zone_code || LPAD((existing_count + i + 1000)::TEXT, 3, '0');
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
            total_created := total_created + 1;
            success_count := success_count + 1;
          EXCEPTION
            WHEN OTHERS THEN
              RAISE NOTICE '    ❌ Failed after retry: %', SQLERRM;
          END;
        WHEN OTHERS THEN
          total_errors := total_errors + 1;
          RAISE NOTICE '    ❌ Error: % (SQLSTATE: %)', SQLERRM, SQLSTATE;
      END;
    END LOOP;
    
    -- Verify final count
    SELECT COUNT(*) INTO existing_count 
    FROM customers 
    WHERE zone_id = zone_rec.id;
    
    RAISE NOTICE '  ✓ Zone % (%): % customers created, Total: % customers', 
      zone_rec.id, zone_rec.name, success_count, existing_count;
    RAISE NOTICE '';
  END LOOP;
  
  -- Final Summary
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '=== FINAL SUMMARY ===';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Total customers created: %', total_created;
  RAISE NOTICE 'Total errors: %', total_errors;
  RAISE NOTICE '';
  
  FOR zone_rec IN 
    SELECT z.id, z.name, s.name as scheme_name, COUNT(c.id) as customer_count
    FROM zones z
    LEFT JOIN schemes s ON z.scheme_id = s.id
    LEFT JOIN customers c ON c.zone_id = z.id
    WHERE z.id BETWEEN 6 AND 15
    GROUP BY z.id, z.name, s.name
    ORDER BY z.id
  LOOP
    RAISE NOTICE '  Zone % (%): % customers', 
      zone_rec.id, zone_rec.name, zone_rec.customer_count;
  END LOOP;
  
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
END $$;

