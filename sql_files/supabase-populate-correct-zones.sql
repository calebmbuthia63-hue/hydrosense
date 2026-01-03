-- Populate customers for the correct zones only
-- Excludes: CBD Zone, North Zone, South Zone, East Zone, West Zone
-- Includes: All scheme zones (Katilu, Lokori, Kakuma, Lake Zone, Lorugum)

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
  RAISE NOTICE 'Starting customer population for scheme zones only...';
  RAISE NOTICE 'Excluding: CBD Zone, North Zone, South Zone, East Zone, West Zone';
  RAISE NOTICE '';
  
  -- Loop through zones EXCEPT old zones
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
    SELECT z.id, z.name, s.name as scheme_name, COUNT(c.id) as customer_count
    FROM zones z
    LEFT JOIN schemes s ON z.scheme_id = s.id
    LEFT JOIN customers c ON c.zone_id = z.id
    WHERE z.name NOT IN ('CBD Zone', 'North Zone', 'South Zone', 'East Zone', 'West Zone')
    GROUP BY z.id, z.name, s.name
    ORDER BY s.name, z.name
  LOOP
    RAISE NOTICE '  % - %: % customers', zone_rec.scheme_name, zone_rec.name, zone_rec.customer_count;
  END LOOP;
  
  SELECT COUNT(*) INTO customer_count FROM customers;
  RAISE NOTICE '';
  RAISE NOTICE 'Total customers in database: %', customer_count;
  RAISE NOTICE '========================================';
END $$;

