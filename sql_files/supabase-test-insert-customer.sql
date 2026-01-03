-- Test script to identify why customers aren't being inserted
-- Run this to see what's happening

-- 1. Check if zones 6-15 exist
SELECT 
  '=== ZONES 6-15 EXISTENCE CHECK ===' as step;

SELECT 
  id,
  name,
  scheme_id
FROM zones
WHERE id BETWEEN 6 AND 15
ORDER BY id;

-- 2. Check customers table structure
SELECT 
  '=== CUSTOMERS TABLE STRUCTURE ===' as step;

SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'customers'
AND column_name IN ('zone_id', 'first_name', 'last_name', 'primary_phone', 'account_number')
ORDER BY ordinal_position;

-- 3. Try a simple test insert for zone 6
SELECT 
  '=== TEST INSERT FOR ZONE 6 ===' as step;

DO $$
DECLARE
  test_zone_id INT := 6;
  zone_exists BOOLEAN;
  test_account TEXT;
  insert_result INT;
BEGIN
  -- Check if zone 6 exists
  SELECT EXISTS(SELECT 1 FROM zones WHERE id = test_zone_id) INTO zone_exists;
  
  IF NOT zone_exists THEN
    RAISE NOTICE 'Zone % does not exist!', test_zone_id;
    RETURN;
  END IF;
  
  RAISE NOTICE 'Zone % exists. Attempting test insert...', test_zone_id;
  
  test_account := 'TUR-ACC-' || EXTRACT(YEAR FROM NOW()) || '-IND-06001';
  
  BEGIN
    INSERT INTO customers (
      first_name, 
      last_name, 
      national_id, 
      primary_phone, 
      account_number,
      zone_id,
      physical_address,
      customer_type,
      customer_category,
      language_preference,
      discount_rate,
      verification_status,
      registration_date,
      created_at,
      updated_at
    )
    VALUES (
      'Test',
      'Customer',
      '12345678',
      '254712345678',
      test_account,
      test_zone_id,
      'Test Area',
      'individual',
      'domestic',
      'en',
      0.00,
      'pending',
      NOW(),
      NOW(),
      NOW()
    )
    RETURNING id INTO insert_result;
    
    RAISE NOTICE '✅ Test insert SUCCESSFUL! Customer ID: %', insert_result;
    
    -- Delete test customer
    DELETE FROM customers WHERE id = insert_result;
    RAISE NOTICE 'Test customer deleted.';
    
  EXCEPTION
    WHEN OTHERS THEN
      RAISE NOTICE '❌ Test insert FAILED: %', SQLERRM;
      RAISE NOTICE 'Error code: %', SQLSTATE;
  END;
END $$;

-- 4. Check current customers for zones 6-15
SELECT 
  '=== CURRENT CUSTOMERS FOR ZONES 6-15 ===' as step;

SELECT 
  zone_id,
  COUNT(*) as customer_count
FROM customers
WHERE zone_id BETWEEN 6 AND 15
GROUP BY zone_id
ORDER BY zone_id;

-- 5. Sample customers if any exist
SELECT 
  '=== SAMPLE CUSTOMERS (if any) ===' as step;

SELECT 
  id,
  first_name,
  last_name,
  account_number,
  zone_id
FROM customers
WHERE zone_id BETWEEN 6 AND 15
ORDER BY zone_id, id
LIMIT 10;

