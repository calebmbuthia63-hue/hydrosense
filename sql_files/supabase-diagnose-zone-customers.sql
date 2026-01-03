-- Diagnostic script to check zone-customer relationships
-- Run this to see what's happening

-- 1. Check which zones exist (ALL zones first)
SELECT 
  '=== ALL ZONES IN DATABASE ===' as section;

SELECT 
  z.id as zone_id,
  z.name as zone_name,
  s.name as scheme_name,
  s.id as scheme_id,
  CASE 
    WHEN z.name IN ('CBD Zone', 'North Zone', 'South Zone', 'East Zone', 'West Zone') THEN 'OLD ZONE'
    ELSE 'SCHEME ZONE'
  END as zone_type
FROM zones z
LEFT JOIN schemes s ON z.scheme_id = s.id
ORDER BY zone_type, s.name, z.name;

-- 1b. Check scheme zones only
SELECT 
  '=== SCHEME ZONES ONLY ===' as section;

SELECT 
  z.id as zone_id,
  z.name as zone_name,
  s.name as scheme_name,
  s.id as scheme_id
FROM zones z
LEFT JOIN schemes s ON z.scheme_id = s.id
WHERE z.name NOT IN ('CBD Zone', 'North Zone', 'South Zone', 'East Zone', 'West Zone')
ORDER BY s.name, z.name;

-- 2. Check customers and their zone assignments
SELECT 
  '=== CUSTOMERS BY ZONE ===' as section;

SELECT 
  z.id as zone_id,
  z.name as zone_name,
  s.name as scheme_name,
  COUNT(c.id) as customer_count,
  COUNT(CASE WHEN c.zone_id IS NULL THEN 1 END) as null_zone_id,
  COUNT(CASE WHEN c.zone_id = z.id THEN 1 END) as matching_zone_id
FROM zones z
LEFT JOIN schemes s ON z.scheme_id = s.id
LEFT JOIN customers c ON c.zone_id = z.id
WHERE z.name NOT IN ('CBD Zone', 'North Zone', 'South Zone', 'East Zone', 'West Zone')
GROUP BY z.id, z.name, s.name
ORDER BY s.name, z.name;

-- 3. Check all customers and their zone_id values
SELECT 
  '=== ALL CUSTOMERS ZONE_ID VALUES ===' as section;

SELECT 
  zone_id,
  COUNT(*) as customer_count
FROM customers
WHERE zone_id IS NOT NULL
GROUP BY zone_id
ORDER BY zone_id;

-- 4. Check if zone_id column exists and sample data
SELECT 
  '=== SAMPLE CUSTOMERS ===' as section;

SELECT 
  id,
  first_name,
  last_name,
  account_number,
  zone_id,
  CASE 
    WHEN zone_id IS NULL THEN 'NULL'
    WHEN zone_id NOT IN (SELECT id FROM zones) THEN 'INVALID ZONE ID'
    ELSE 'VALID'
  END as zone_status
FROM customers
ORDER BY id
LIMIT 10;

-- 5. Check zone IDs that exist vs zone_ids in customers
SELECT 
  '=== ZONE ID COMPARISON ===' as section;

SELECT 
  'Zones that exist:' as info,
  STRING_AGG(z.id::TEXT, ', ' ORDER BY z.id) as zone_ids
FROM zones z
WHERE z.name NOT IN ('CBD Zone', 'North Zone', 'South Zone', 'East Zone', 'West Zone');

SELECT 
  'Zone IDs in customers table:' as info,
  STRING_AGG(DISTINCT c.zone_id::TEXT, ', ') as zone_ids
FROM (
  SELECT DISTINCT zone_id 
  FROM customers 
  WHERE zone_id IS NOT NULL 
  ORDER BY zone_id
) c;

