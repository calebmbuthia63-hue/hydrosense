-- Create schemes table if it doesn't exist
CREATE TABLE IF NOT EXISTS schemes (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Insert Schemes FIRST (before updating zones)
INSERT INTO schemes (name) 
SELECT 'Katilu Scheme' 
WHERE NOT EXISTS (SELECT 1 FROM schemes WHERE name = 'Katilu Scheme');

INSERT INTO schemes (name) 
SELECT 'Lokori Scheme' 
WHERE NOT EXISTS (SELECT 1 FROM schemes WHERE name = 'Lokori Scheme');

INSERT INTO schemes (name) 
SELECT 'Kakuma Scheme' 
WHERE NOT EXISTS (SELECT 1 FROM schemes WHERE name = 'Kakuma Scheme');

INSERT INTO schemes (name) 
SELECT 'Lake Zone Scheme' 
WHERE NOT EXISTS (SELECT 1 FROM schemes WHERE name = 'Lake Zone Scheme');

INSERT INTO schemes (name) 
SELECT 'Lorugum Scheme' 
WHERE NOT EXISTS (SELECT 1 FROM schemes WHERE name = 'Lorugum Scheme');

-- Create zones table if it doesn't exist (update existing zones table)
-- First, check if zones table exists and add scheme_id if needed
DO $$ 
DECLARE
  default_scheme_id INTEGER;
BEGIN
  -- Add scheme_id column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'zones' AND column_name = 'scheme_id'
  ) THEN
    ALTER TABLE zones ADD COLUMN scheme_id INTEGER;
  END IF;
  
  -- Add created_at and updated_at if they don't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'zones' AND column_name = 'created_at'
  ) THEN
    ALTER TABLE zones ADD COLUMN created_at TIMESTAMP DEFAULT NOW();
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'zones' AND column_name = 'updated_at'
  ) THEN
    ALTER TABLE zones ADD COLUMN updated_at TIMESTAMP DEFAULT NOW();
  END IF;
  
  -- Get or create a default scheme for existing zones
  SELECT id INTO default_scheme_id FROM schemes WHERE name = 'Katilu Scheme' LIMIT 1;
  
  IF default_scheme_id IS NULL THEN
    -- Create Katilu Scheme if it doesn't exist
    INSERT INTO schemes (name) VALUES ('Katilu Scheme') RETURNING id INTO default_scheme_id;
  END IF;
  
  -- Update existing zones with NULL scheme_id to use the default scheme
  UPDATE zones SET scheme_id = default_scheme_id WHERE scheme_id IS NULL;
  
  -- Add foreign key constraint if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'zones_scheme_id_schemes_id_fk'
  ) THEN
    ALTER TABLE zones ADD CONSTRAINT zones_scheme_id_schemes_id_fk 
    FOREIGN KEY (scheme_id) REFERENCES schemes(id);
  END IF;
  
  -- Make scheme_id NOT NULL after updating all NULL values
  ALTER TABLE zones ALTER COLUMN scheme_id SET NOT NULL;
END $$;

-- Add zone_id to customers table if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'customers' AND column_name = 'zone_id'
  ) THEN
    ALTER TABLE customers ADD COLUMN zone_id INTEGER 
    REFERENCES zones(id);
  END IF;
END $$;

-- Insert Zones for Katilu Scheme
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

-- Insert Zones for Lokori Scheme
INSERT INTO zones (scheme_id, name, sla_hours)
SELECT s.id, 'Lokori Center Zone', 72
FROM schemes s
WHERE s.name = 'Lokori Scheme'
AND NOT EXISTS (SELECT 1 FROM zones WHERE name = 'Lokori Center Zone' AND scheme_id = s.id);

-- Insert Zones for Kakuma Scheme
INSERT INTO zones (scheme_id, name, sla_hours)
SELECT s.id, 'Gold Zone', 72
FROM schemes s
WHERE s.name = 'Kakuma Scheme'
AND NOT EXISTS (SELECT 1 FROM zones WHERE name = 'Gold Zone' AND scheme_id = s.id);

-- Insert Zones for Lake Zone Scheme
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

-- Insert Zones for Lorugum Scheme
INSERT INTO zones (scheme_id, name, sla_hours)
SELECT s.id, 'Nadapal Zone', 72
FROM schemes s
WHERE s.name = 'Lorugum Scheme'
AND NOT EXISTS (SELECT 1 FROM zones WHERE name = 'Nadapal Zone' AND scheme_id = s.id);

-- Verify the data
SELECT 
  s.name as scheme_name,
  COUNT(z.id) as zone_count,
  STRING_AGG(z.name, ', ' ORDER BY z.name) as zones
FROM schemes s
LEFT JOIN zones z ON z.scheme_id = s.id
GROUP BY s.id, s.name
ORDER BY s.name;

