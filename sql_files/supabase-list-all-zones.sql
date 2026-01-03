-- Simple script to list ALL zones and their details
-- This will help identify which zones exist

-- All zones with scheme info
SELECT 
  z.id as zone_id,
  z.name as zone_name,
  z.scheme_id,
  s.name as scheme_name,
  COUNT(c.id) as customer_count
FROM zones z
LEFT JOIN schemes s ON z.scheme_id = s.id
LEFT JOIN customers c ON c.zone_id = z.id
GROUP BY z.id, z.name, z.scheme_id, s.name
ORDER BY z.id;

-- Count zones by type
SELECT 
  CASE 
    WHEN z.name IN ('CBD Zone', 'North Zone', 'South Zone', 'East Zone', 'West Zone') THEN 'Old Zones'
    ELSE 'Scheme Zones'
  END as zone_type,
  COUNT(*) as zone_count
FROM zones z
GROUP BY zone_type;

-- Expected scheme zones (for reference)
SELECT 
  'Expected Zones' as info,
  'Katilu Center Zone, Lopur Zone, Korinyang Zone, Lokapel Zone, Kalemngorok Zone' as katilu_zones,
  'Lokori Center Zone' as lokori_zones,
  'Gold Zone' as kakuma_zones,
  'Nachukui Zone, Lowoarengak Zone' as lake_zones,
  'Nadapal Zone' as lorugum_zones;

