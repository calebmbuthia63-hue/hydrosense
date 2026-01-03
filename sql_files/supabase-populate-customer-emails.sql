-- Populate email field in customers table
-- This script generates email addresses for customers who don't have one

DO $$
DECLARE
  customer_rec RECORD;
  email_addr TEXT;
BEGIN
  -- Loop through all customers
  FOR customer_rec IN 
    SELECT id, first_name, last_name, email, primary_phone
    FROM customers
    WHERE email IS NULL OR email = ''
  LOOP
    -- Generate email: firstname.lastname@example.com
    -- Use phone number as fallback if name is not suitable
    email_addr := LOWER(REGEXP_REPLACE(customer_rec.first_name, '[^a-zA-Z]', '', 'g')) || 
                  '.' || 
                  LOWER(REGEXP_REPLACE(customer_rec.last_name, '[^a-zA-Z]', '', 'g')) || 
                  '@example.com';
    
    -- If email would be empty or invalid, use phone-based email
    IF email_addr = '@example.com' OR LENGTH(email_addr) < 10 THEN
      email_addr := 'customer' || customer_rec.id || '@example.com';
    END IF;
    
    -- Update customer email
    UPDATE customers
    SET email = email_addr,
        updated_at = NOW()
    WHERE id = customer_rec.id;
    
    RAISE NOTICE 'Updated customer %: % -> %', customer_rec.id, customer_rec.first_name || ' ' || customer_rec.last_name, email_addr;
  END LOOP;
  
  RAISE NOTICE 'Email population completed';
END $$;

-- Verify results
SELECT 
  COUNT(*) as total_customers,
  COUNT(email) as customers_with_email,
  COUNT(*) - COUNT(email) as customers_without_email
FROM customers;

