-- Assign existing customers to zones if they don't have zone_id
-- This will randomly assign customers to zones

DO $$
DECLARE
  zone_rec RECORD;
  customer_rec RECORD;
  customers_per_zone INT;
  zone_customer_count INT;
  assigned_count INT := 0;
BEGIN
  RAISE NOTICE 'Starting to assign customers to zones...';
  RAISE NOTICE '';
  
  -- Count customers without zones
  SELECT COUNT(*) INTO assigned_count 
  FROM customers 
  WHERE zone_id IS NULL;
  
  IF assigned_count = 0 THEN
    RAISE NOTICE 'All customers already have zone assignments.';
    RETURN;
  END IF;
  
  RAISE NOTICE 'Found % customers without zone assignments', assigned_count;
  RAISE NOTICE '';
  
  -- Get all zones
  FOR zone_rec IN SELECT id, name FROM zones ORDER BY id
  LOOP
    -- Calculate how many customers to assign to this zone
    -- Distribute customers evenly across zones
    SELECT COUNT(*) INTO zone_customer_count FROM zones;
    customers_per_zone := CEIL(assigned_count::NUMERIC / zone_customer_count);
    
    -- Assign customers to this zone
    FOR customer_rec IN 
      SELECT id FROM customers 
      WHERE zone_id IS NULL 
      LIMIT customers_per_zone
    LOOP
      UPDATE customers 
      SET zone_id = zone_rec.id,
          updated_at = NOW()
      WHERE id = customer_rec.id;
      
      assigned_count := assigned_count - 1;
    END LOOP;
    
    SELECT COUNT(*) INTO zone_customer_count 
    FROM customers 
    WHERE zone_id = zone_rec.id;
    
    RAISE NOTICE 'Zone % (%): % customers', zone_rec.name, zone_rec.id, zone_customer_count;
  END LOOP;
  
  RAISE NOTICE '';
  RAISE NOTICE 'Assignment complete!';
  
  -- Summary
  RAISE NOTICE '';
  RAISE NOTICE '=== Summary ===';
  FOR zone_rec IN 
    SELECT z.id, z.name, s.name as scheme_name, COUNT(c.id) as customer_count
    FROM zones z
    LEFT JOIN schemes s ON z.scheme_id = s.id
    LEFT JOIN customers c ON c.zone_id = z.id
    GROUP BY z.id, z.name, s.name
    ORDER BY s.name, z.name
  LOOP
    RAISE NOTICE '  % - %: % customers', zone_rec.scheme_name, zone_rec.name, zone_rec.customer_count;
  END LOOP;
END $$;

