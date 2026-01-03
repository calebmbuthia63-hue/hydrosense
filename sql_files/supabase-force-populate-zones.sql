-- Force populate customers for scheme zones
-- This script will create customers even if some already exist
-- It uses a more robust approach with better error handling

DO $$
DECLARE
  zone_rec RECORD;
  first_names TEXT[] := ARRAY[
    'John', 'Mary', 'Peter', 'Jane', 'James', 'Sarah', 'David', 'Grace',
    'Michael', 'Ruth', 'Joseph', 'Esther', 'Daniel', 'Faith', 'Paul', 'Hope',
    'Simon', 'Joy', 'Thomas', 'Mercy', 'Andrew', 'Peace', 'Mark', 'Charity',
    'Luke', 'Patience', 'Stephen', 'Priscilla', 'Philip', 'Naomi', 'Esther',
    'Rebecca', 'Hannah', 'Samuel', 'Joshua', 'Caleb', 'Miriam', 'Deborah'
  ];
  last_names TEXT[] := ARRAY[
    'Kimani', 'Wambui', 'Otieno', 'Njeri', 'Ochieng', 'Achieng', 'Mwangi', 'Wanjiru',
    'Kipchoge', 'Chebet', 'Korir', 'Jepchirchir', 'Kiprotich', 'Kosgei', 'Mutai', 'Chepngetich',
    'Onyango', 'Akinyi', 'Omondi', 'Adhiambo', 'Atieno', 'Kipngetich', 'Jepkosgei', 'Kipruto',
    'Jepkemboi', 'Kipchumba', 'Chepkoech', 'Kiprotich', 'Kosgei', 'Mutai', 'Kipkorir',
    'Kipkemoi', 'Kipruto', 'Kipchirchir', 'Kipngeno', 'Kipkosgei', 'Kiprotich', 'Kipchoge'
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
BEGIN
  RAISE NOTICE '========================================';
  RAISE NOTICE '=== FORCE POPULATE SCHEME ZONES ===';
  RAISE NOTICE '========================================';
  RAISE NOTICE '';
  
  -- First, verify zones exist
  RAISE NOTICE 'Verifying scheme zones exist...';
  FOR zone_rec IN 
    SELECT z.id, z.name, s.name as scheme_name
    FROM zones z
    LEFT JOIN schemes s ON z.scheme_id = s.id
    WHERE z.name NOT IN ('CBD Zone', 'North Zone', 'South Zone', 'East Zone', 'West Zone')
    ORDER BY z.id
  LOOP
    SELECT COUNT(*) INTO existing_count 
    FROM customers 
    WHERE zone_id = zone_rec.id;
    RAISE NOTICE '  Zone ID %: % (Scheme: %) - Current: % customers', 
      zone_rec.id, zone_rec.name, zone_rec.scheme_name, existing_count;
  END LOOP;
  
  RAISE NOTICE '';
  RAISE NOTICE 'Starting population (will create 15 customers per zone)...';
  RAISE NOTICE '';
  
  -- Loop through scheme zones
  FOR zone_rec IN 
    SELECT z.id, z.name, s.name as scheme_name
    FROM zones z
    LEFT JOIN schemes s ON z.scheme_id = s.id
    WHERE z.name NOT IN ('CBD Zone', 'North Zone', 'South Zone', 'East Zone', 'West Zone')
    ORDER BY z.id
  LOOP
    RAISE NOTICE 'Processing zone: % (ID: %) [Scheme: %]', zone_rec.name, zone_rec.id, zone_rec.scheme_name;
    
    -- Always create 15 customers per zone
    customer_count := 15;
    success_count := 0;
    
    FOR i IN 1..customer_count
    LOOP
      -- Generate unique data each time
      first_name := first_names[1 + FLOOR(RANDOM() * array_length(first_names, 1))];
      last_name := last_names[1 + FLOOR(RANDOM() * array_length(last_names, 1))];
      national_id := LPAD(FLOOR(RANDOM() * 99999999)::TEXT, 8, '0');
      phone := '254' || LPAD(FLOOR(700 + RANDOM() * 100)::TEXT, 3, '0') || LPAD(FLOOR(RANDOM() * 9999999)::TEXT, 7, '0');
      
      -- Generate unique account number with timestamp component
      zone_code := LPAD(zone_rec.id::TEXT, 2, '0');
      customer_code := LPAD((EXTRACT(EPOCH FROM NOW())::BIGINT % 1000 + i)::TEXT, 3, '0');
      account_num := 'TUR-ACC-' || EXTRACT(YEAR FROM NOW()) || '-IND-' || zone_code || customer_code;
      
      email_addr := LOWER(first_name) || '.' || LOWER(last_name) || '.' || zone_rec.id::TEXT || '@example.com';
      lang_pref := CASE WHEN RANDOM() > 0.5 THEN 'en' ELSE 'sw' END;
      cust_category := CASE WHEN RANDOM() > 0.7 THEN 'commercial' ELSE 'domestic' END;
      discount_rt := CASE WHEN RANDOM() > 0.7 THEN (RANDOM() * 10)::NUMERIC(5,2) ELSE 0.00 END;
      verif_status := CASE WHEN RANDOM() > 0.3 THEN 'verified' ELSE 'pending' END;
      
      -- Insert customer with detailed error handling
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
          RAISE NOTICE '  ✅ [%/%] Created: % % (%) [zone_id: %]', 
            i, customer_count, first_name, last_name, account_num, zone_rec.id;
        END IF;
      EXCEPTION
        WHEN unique_violation THEN
          total_errors := total_errors + 1;
          -- Try with different account number
          account_num := 'TUR-ACC-' || EXTRACT(YEAR FROM NOW()) || '-IND-' || zone_code || LPAD((i + 1000)::TEXT, 3, '0');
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
              RAISE NOTICE '  ❌ Failed after retry: %', SQLERRM;
          END;
        WHEN OTHERS THEN
          total_errors := total_errors + 1;
          RAISE NOTICE '  ❌ Error: % (SQLSTATE: %)', SQLERRM, SQLSTATE;
      END;
    END LOOP;
    
    RAISE NOTICE '  ✓ Zone %: % customers created successfully', zone_rec.name, success_count;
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
    WHERE z.name NOT IN ('CBD Zone', 'North Zone', 'South Zone', 'East Zone', 'West Zone')
    GROUP BY z.id, z.name, s.name
    ORDER BY s.name, z.name
  LOOP
    RAISE NOTICE '  % - % (ID: %): % customers', 
      zone_rec.scheme_name, zone_rec.name, zone_rec.id, zone_rec.customer_count;
  END LOOP;
  
  SELECT COUNT(*) INTO customer_count FROM customers;
  RAISE NOTICE '';
  RAISE NOTICE 'Total customers in database: %', customer_count;
  RAISE NOTICE '========================================';
END $$;

