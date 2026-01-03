-- Check customers and their zone assignments
-- Run this in Supabase SQL Editor to see what's in the database

-- Check total customers
SELECT COUNT(*) as total_customers FROM customers;

-- Check customers with zone assignments
SELECT 
  COUNT(*) as customers_with_zones,
  COUNT(DISTINCT zone_id) as zones_with_customers
FROM customers 
WHERE zone_id IS NOT NULL;

-- Check customers without zone assignments
SELECT COUNT(*) as customers_without_zones
FROM customers 
WHERE zone_id IS NULL;

-- Show sample customers with their zone info
SELECT 
  c.id,
  c.first_name,
  c.last_name,
  c.account_number,
  c.zone_id,
  z.name as zone_name,
  s.name as scheme_name
FROM customers c
LEFT JOIN zones z ON c.zone_id = z.id
LEFT JOIN schemes s ON z.scheme_id = s.id
ORDER BY c.id
LIMIT 20;

-- Show customers per zone
SELECT 
  z.id as zone_id,
  z.name as zone_name,
  s.name as scheme_name,
  COUNT(c.id) as customer_count
FROM zones z
LEFT JOIN schemes s ON z.scheme_id = s.id
LEFT JOIN customers c ON c.zone_id = z.id
GROUP BY z.id, z.name, s.name
ORDER BY s.name, z.name;

