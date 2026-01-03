-- Populate all zones with dummy customers
-- Run this AFTER running supabase-add-customer-columns.sql

-- Kenyan first and last names
DO $$
DECLARE
  zone_rec RECORD;
  first_names TEXT[] := ARRAY['John', 'Mary', 'Peter', 'Jane', 'James', 'Sarah', 'David', 'Grace', 'Michael', 'Ruth', 'Joseph', 'Esther', 'Daniel', 'Faith', 'Paul', 'Hope', 'Simon', 'Joy', 'Thomas', 'Mercy'];
  last_names TEXT[] := ARRAY['Kimani', 'Wambui', 'Otieno', 'Njeri', 'Ochieng', 'Achieng', 'Mwangi', 'Wanjiru', 'Kipchoge', 'Chebet', 'Korir', 'Jepchirchir', 'Kiprotich', 'Kosgei', 'Mutai', 'Chepngetich', 'Onyango', 'Akinyi', 'Omondi', 'Adhiambo'];
  sub_locations TEXT[] := ARRAY['Katilu Center', 'Lopur', 'Korinyang', 'Lokapel', 'Kalemngorok', 'Lokori Center', 'Gold Zone', 'Nachukui', 'Lowoarengak', 'Nadapal'];
  wards TEXT[] := ARRAY['Katilu Ward', 'Lokori Ward', 'Kakuma Ward', 'Lake Zone Ward', 'Lorugum Ward'];
  customer_count INT;
  i INT;
  first_name TEXT;
  last_name TEXT;
  national_id TEXT;
  phone TEXT;
  account_num TEXT;
  sub_loc TEXT;
  ward_name TEXT;
  email_addr TEXT;
  lang_pref TEXT;
  water_source TEXT;
  cust_category TEXT;
BEGIN
  -- Loop through all zones
  FOR zone_rec IN SELECT id, name FROM zones ORDER BY id
  LOOP
    -- Check if zone already has customers
    SELECT COUNT(*) INTO customer_count 
    FROM customers 
    WHERE zone_id = zone_rec.id;
    
    IF customer_count > 0 THEN
      RAISE NOTICE 'Zone % (%) already has % customers. Skipping...', zone_rec.name, zone_rec.id, customer_count;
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
      account_num := 'TUR-ACC-' || EXTRACT(YEAR FROM NOW()) || '-IND-' || LPAD(zone_rec.id::TEXT, 2, '0') || LPAD(i::TEXT, 3, '0');
      sub_loc := sub_locations[1 + FLOOR(RANDOM() * array_length(sub_locations, 1))];
      ward_name := wards[1 + FLOOR(RANDOM() * array_length(wards, 1))];
      email_addr := LOWER(first_name) || '.' || LOWER(last_name) || '@example.com';
      lang_pref := CASE WHEN RANDOM() > 0.5 THEN 'en' ELSE 'sw' END;
      water_source := (ARRAY['tap', 'borehole', 'river'])[1 + FLOOR(RANDOM() * 3)];
      cust_category := CASE WHEN RANDOM() > 0.7 THEN 'commercial' ELSE 'domestic' END;
      
      -- Insert customer
      BEGIN
        INSERT INTO customers (
          first_name, last_name, national_id, primary_phone, account_number,
          zone_id, sub_location, ward, physical_address, email,
          customer_type, customer_category,
          language_preference, is_nomadic, water_source_preference,
          credit_limit, discount_rate, is_subsidy_eligible, verification_status
        )
        VALUES (
          first_name, last_name, national_id, phone, account_num,
          zone_rec.id, sub_loc, ward_name, sub_loc || ' Area', email_addr,
          'individual', cust_category,
          lang_pref, RANDOM() > 0.8, water_source,
          (RANDOM() * 5000)::NUMERIC(10,2), 
          CASE WHEN RANDOM() > 0.7 THEN (RANDOM() * 10)::NUMERIC(5,2) ELSE 0.00 END,
          RANDOM() > 0.7,
          CASE WHEN RANDOM() > 0.3 THEN 'verified' ELSE 'pending' END
        );
        
        RAISE NOTICE '  Created: % % (%)', first_name, last_name, account_num;
      EXCEPTION
        WHEN unique_violation THEN
          RAISE NOTICE '  Skipping duplicate: % %', first_name, last_name;
        WHEN OTHERS THEN
          RAISE NOTICE '  Error creating customer: %', SQLERRM;
      END;
    END LOOP;
  END LOOP;
  
  -- Summary
  RAISE NOTICE '';
  RAISE NOTICE '=== Summary ===';
  FOR zone_rec IN SELECT id, name FROM zones ORDER BY id
  LOOP
    SELECT COUNT(*) INTO customer_count 
    FROM customers 
    WHERE zone_id = zone_rec.id;
    RAISE NOTICE '  %: % customers', zone_rec.name, customer_count;
  END LOOP;
  
  SELECT COUNT(*) INTO customer_count FROM customers;
  RAISE NOTICE '';
  RAISE NOTICE 'Total customers created: %', customer_count;
END $$;

