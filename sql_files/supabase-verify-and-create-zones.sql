-- Verify and create all scheme zones if missing
-- This ensures all 10 scheme zones exist

-- First, show what zones currently exist
SELECT 
  '=== CURRENT ZONES ===' as section;

SELECT 
  z.id,
  z.name,
  s.name as scheme_name
FROM zones z
LEFT JOIN schemes s ON z.scheme_id = s.id
WHERE z.name NOT IN ('CBD Zone', 'North Zone', 'South Zone', 'East Zone', 'West Zone')
ORDER BY s.name, z.name;

-- Create/verify schemes first
DO $$
BEGIN
  -- Katilu Scheme
  IF NOT EXISTS (SELECT 1 FROM schemes WHERE name = 'Katilu Scheme') THEN
    INSERT INTO schemes (name) VALUES ('Katilu Scheme');
    RAISE NOTICE 'Created Katilu Scheme';
  END IF;
  
  -- Lokori Scheme
  IF NOT EXISTS (SELECT 1 FROM schemes WHERE name = 'Lokori Scheme') THEN
    INSERT INTO schemes (name) VALUES ('Lokori Scheme');
    RAISE NOTICE 'Created Lokori Scheme';
  END IF;
  
  -- Kakuma Scheme
  IF NOT EXISTS (SELECT 1 FROM schemes WHERE name = 'Kakuma Scheme') THEN
    INSERT INTO schemes (name) VALUES ('Kakuma Scheme');
    RAISE NOTICE 'Created Kakuma Scheme';
  END IF;
  
  -- Lake Zone Scheme
  IF NOT EXISTS (SELECT 1 FROM schemes WHERE name = 'Lake Zone Scheme') THEN
    INSERT INTO schemes (name) VALUES ('Lake Zone Scheme');
    RAISE NOTICE 'Created Lake Zone Scheme';
  END IF;
  
  -- Lorugum Scheme
  IF NOT EXISTS (SELECT 1 FROM schemes WHERE name = 'Lorugum Scheme') THEN
    INSERT INTO schemes (name) VALUES ('Lorugum Scheme');
    RAISE NOTICE 'Created Lorugum Scheme';
  END IF;
END $$;

-- Create zones for Katilu Scheme
INSERT INTO zones (scheme_id, name, sla_hours)
SELECT s.id, 'Katilu Center Zone', 72
FROM schemes s
WHERE s.name = 'Katilu Scheme'
AND NOT EXISTS (SELECT 1 FROM zones WHERE name = 'Katilu Center Zone' AND scheme_id = s.id);

INSERT INTO zones (scheme_id, name, sla_hours)
SELECT s.id, 'Lopur Zone', 72
FROM schemes s
WHERE s.name = 'Katilu Scheme'
AND NOT EXISTS (SELECT 1 FROM zones WHERE name = 'Lopur Zone' AND scheme_id = s.id);

INSERT INTO zones (scheme_id, name, sla_hours)
SELECT s.id, 'Korinyang Zone', 72
FROM schemes s
WHERE s.name = 'Katilu Scheme'
AND NOT EXISTS (SELECT 1 FROM zones WHERE name = 'Korinyang Zone' AND scheme_id = s.id);

INSERT INTO zones (scheme_id, name, sla_hours)
SELECT s.id, 'Lokapel Zone', 72
FROM schemes s
WHERE s.name = 'Katilu Scheme'
AND NOT EXISTS (SELECT 1 FROM zones WHERE name = 'Lokapel Zone' AND scheme_id = s.id);

INSERT INTO zones (scheme_id, name, sla_hours)
SELECT s.id, 'Kalemngorok Zone', 72
FROM schemes s
WHERE s.name = 'Katilu Scheme'
AND NOT EXISTS (SELECT 1 FROM zones WHERE name = 'Kalemngorok Zone' AND scheme_id = s.id);

-- Create zones for Lokori Scheme
INSERT INTO zones (scheme_id, name, sla_hours)
SELECT s.id, 'Lokori Center Zone', 72
FROM schemes s
WHERE s.name = 'Lokori Scheme'
AND NOT EXISTS (SELECT 1 FROM zones WHERE name = 'Lokori Center Zone' AND scheme_id = s.id);

-- Create zones for Kakuma Scheme
INSERT INTO zones (scheme_id, name, sla_hours)
SELECT s.id, 'Gold Zone', 72
FROM schemes s
WHERE s.name = 'Kakuma Scheme'
AND NOT EXISTS (SELECT 1 FROM zones WHERE name = 'Gold Zone' AND scheme_id = s.id);

-- Create zones for Lake Zone Scheme
INSERT INTO zones (scheme_id, name, sla_hours)
SELECT s.id, 'Nachukui Zone', 72
FROM schemes s
WHERE s.name = 'Lake Zone Scheme'
AND NOT EXISTS (SELECT 1 FROM zones WHERE name = 'Nachukui Zone' AND scheme_id = s.id);

INSERT INTO zones (scheme_id, name, sla_hours)
SELECT s.id, 'Lowoarengak Zone', 72
FROM schemes s
WHERE s.name = 'Lake Zone Scheme'
AND NOT EXISTS (SELECT 1 FROM zones WHERE name = 'Lowoarengak Zone' AND scheme_id = s.id);

-- Create zones for Lorugum Scheme
INSERT INTO zones (scheme_id, name, sla_hours)
SELECT s.id, 'Nadapal Zone', 72
FROM schemes s
WHERE s.name = 'Lorugum Scheme'
AND NOT EXISTS (SELECT 1 FROM zones WHERE name = 'Nadapal Zone' AND scheme_id = s.id);

-- Final verification
SELECT 
  '=== FINAL ZONE COUNT ===' as section;

SELECT 
  s.name as scheme_name,
  COUNT(z.id) as zone_count,
  STRING_AGG(z.name, ', ' ORDER BY z.name) as zones
FROM schemes s
LEFT JOIN zones z ON z.scheme_id = s.id
WHERE s.name IN ('Katilu Scheme', 'Lokori Scheme', 'Kakuma Scheme', 'Lake Zone Scheme', 'Lorugum Scheme')
GROUP BY s.id, s.name
ORDER BY s.name;

SELECT 
  'Total scheme zones:' as info,
  COUNT(*) as count
FROM zones z
WHERE z.name NOT IN ('CBD Zone', 'North Zone', 'South Zone', 'East Zone', 'West Zone');

