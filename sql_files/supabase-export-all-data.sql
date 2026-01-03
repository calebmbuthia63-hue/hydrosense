-- Export all data from customers, zones, and schemes tables
-- Run this in Supabase SQL Editor and copy the results

-- 1. Export Customers (as INSERT statements)
SELECT 
  'INSERT INTO customers (first_name, last_name, national_id, primary_phone, account_number, zone_id, physical_address, email, customer_type, customer_category, language_preference, discount_rate, verification_status, registration_date, created_at, updated_at) VALUES (' ||
  quote_literal(first_name) || ', ' ||
  quote_literal(last_name) || ', ' ||
  COALESCE(quote_literal(national_id), 'NULL') || ', ' ||
  quote_literal(primary_phone) || ', ' ||
  quote_literal(account_number) || ', ' ||
  COALESCE(zone_id::TEXT, 'NULL') || ', ' ||
  COALESCE(quote_literal(physical_address), 'NULL') || ', ' ||
  COALESCE(quote_literal(email), 'NULL') || ', ' ||
  COALESCE(quote_literal(customer_type), 'NULL') || ', ' ||
  COALESCE(quote_literal(customer_category), 'NULL') || ', ' ||
  COALESCE(quote_literal(language_preference), 'NULL') || ', ' ||
  COALESCE(discount_rate::TEXT, '0.00') || ', ' ||
  COALESCE(quote_literal(verification_status), 'NULL') || ', ' ||
  COALESCE(quote_literal(registration_date::TEXT), 'NULL') || ', ' ||
  COALESCE(quote_literal(created_at::TEXT), 'NULL') || ', ' ||
  COALESCE(quote_literal(updated_at::TEXT), 'NULL') || ');' as insert_statement
FROM customers
ORDER BY id;

-- 2. Export Zones (as INSERT statements)
SELECT 
  'INSERT INTO zones (name, scheme_id, description, created_at, updated_at) VALUES (' ||
  quote_literal(name) || ', ' ||
  COALESCE(scheme_id::TEXT, 'NULL') || ', ' ||
  COALESCE(quote_literal(description), 'NULL') || ', ' ||
  COALESCE(quote_literal(created_at::TEXT), 'NULL') || ', ' ||
  COALESCE(quote_literal(updated_at::TEXT), 'NULL') || ');' as insert_statement
FROM zones
ORDER BY id;

-- 3. Export Schemes (as INSERT statements)
SELECT 
  'INSERT INTO schemes (name, description, created_at, updated_at) VALUES (' ||
  quote_literal(name) || ', ' ||
  COALESCE(quote_literal(description), 'NULL') || ', ' ||
  COALESCE(quote_literal(created_at::TEXT), 'NULL') || ', ' ||
  COALESCE(quote_literal(updated_at::TEXT), 'NULL') || ');' as insert_statement
FROM schemes
ORDER BY id;

-- Alternative: Export as CSV format (easier to import into Excel/MySQL)
-- Uncomment and run separately:

/*
-- Export Customers as CSV
SELECT 
  id,
  first_name,
  last_name,
  national_id,
  primary_phone,
  account_number,
  zone_id,
  physical_address,
  email,
  customer_type,
  customer_category,
  language_preference,
  discount_rate,
  verification_status,
  registration_date,
  created_at,
  updated_at
FROM customers
ORDER BY id;
*/

/*
-- Export Zones as CSV
SELECT 
  id,
  name,
  scheme_id,
  description,
  created_at,
  updated_at
FROM zones
ORDER BY id;
*/

/*
-- Export Schemes as CSV
SELECT 
  id,
  name,
  description,
  created_at,
  updated_at
FROM schemes
ORDER BY id;
*/

