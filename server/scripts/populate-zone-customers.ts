import "dotenv/config";
import { storage } from "../storage";
import { customerService } from "../services/customer_service";
import { db } from "../db";
import { zones, customers } from "@shared/schema";
import { eq, or, sql } from "drizzle-orm";

// Kenyan first names
const firstNames = [
  "John", "Mary", "Peter", "Jane", "James", "Sarah", "David", "Grace",
  "Michael", "Ruth", "Joseph", "Esther", "Daniel", "Faith", "Paul", "Hope",
  "Simon", "Joy", "Thomas", "Mercy", "Andrew", "Peace", "Mark", "Charity",
  "Luke", "Patience", "Stephen", "Priscilla", "Philip", "Naomi"
];

// Kenyan last names
const lastNames = [
  "Kimani", "Wambui", "Otieno", "Njeri", "Ochieng", "Achieng", "Mwangi", "Wanjiru",
  "Kipchoge", "Chebet", "Korir", "Jepchirchir", "Kiprotich", "Kosgei", "Mutai", "Chepngetich",
  "Onyango", "Akinyi", "Omondi", "Adhiambo", "Onyango", "Atieno", "Ochieng", "Achieng",
  "Kipngetich", "Jepkosgei", "Kipruto", "Jepkemboi", "Kipchumba", "Chepkoech"
];

// Turkana locations
const subLocations = [
  "Katilu Center", "Lopur", "Korinyang", "Lokapel", "Kalemngorok",
  "Lokori Center", "Gold Zone", "Nachukui", "Lowoarengak", "Nadapal"
];

const wards = [
  "Katilu Ward", "Lokori Ward", "Kakuma Ward", "Lake Zone Ward", "Lorugum Ward"
];

// Generate random Kenyan phone number
function generatePhoneNumber(): string {
  const prefixes = ["701", "702", "703", "704", "705", "706", "707", "708", "709", "710", "711", "712", "713", "714", "715", "716", "717", "718", "719", "720", "721", "722", "723", "724", "725", "726", "727", "728", "729", "730", "731", "732", "733", "734", "735", "736", "737", "738", "739", "740", "741", "742", "743", "744", "745", "746", "747", "748", "749", "750", "751", "752", "753", "754", "755", "756", "757", "758", "759", "760", "761", "762", "763", "764", "765", "766", "767", "768", "769", "770", "771", "772", "773", "774", "775", "776", "777", "778", "779", "780", "781", "782", "783", "784", "785", "786", "787", "788", "789", "790", "791", "792", "793", "794", "795", "796", "797", "798", "799"];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const suffix = Math.floor(1000000 + Math.random() * 9000000).toString();
  return `254${prefix}${suffix}`;
}

// Generate Kenyan National ID (8 digits)
function generateNationalId(): string {
  return Math.floor(10000000 + Math.random() * 90000000).toString();
}

// Generate unique account number based on zone
function generateAccountNumber(zoneId: number, customerIndex: number): string {
  const year = new Date().getFullYear();
  const zoneCode = zoneId.toString().padStart(2, '0');
  const customerCode = (customerIndex + 1).toString().padStart(3, '0');
  return `TUR-ACC-${year}-IND-${zoneCode}${customerCode}`;
}

async function populateZoneCustomers() {
  try {
    console.log("Starting to populate zones with dummy customers...\n");

    // Get all zones
    const allZones = await storage.getZones();
    console.log(`Found ${allZones.length} zones\n`);

    if (allZones.length === 0) {
      console.log("No zones found. Please seed schemes and zones first.");
      process.exit(1);
    }

    let totalCustomers = 0;

    for (const zone of allZones) {
      console.log(`\nProcessing zone: ${zone.name} (ID: ${zone.id})`);

      // Check if zone already has customers using raw SQL to handle missing columns
      let existingCount = 0;
      try {
        const result = await db.execute(
          sql`SELECT COUNT(*) as count FROM customers WHERE zone_id = ${zone.id}`
        );
        existingCount = Number(result.rows[0]?.count || 0);
      } catch (e: any) {
        if (e.message?.includes('zone_id') || e.code === '42703') {
          console.log(`  ⚠️  zone_id column doesn't exist. Will add customers without zone assignment...`);
          // Continue but won't assign zoneId in INSERT
        } else {
          throw e;
        }
      }

      if (existingCount > 0) {
        console.log(`  ⚠️  Zone already has ${existingCount} customers. Skipping...`);
        continue;
      }

      // Generate 5-15 customers per zone
      const customerCount = Math.floor(Math.random() * 11) + 5; // 5-15 customers
      console.log(`  Creating ${customerCount} customers...`);

      for (let i = 0; i < customerCount; i++) {
        try {
          const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
          const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
          const nationalId = generateNationalId();
          const primaryPhone = generatePhoneNumber();
          const accountNumber = generateAccountNumber(zone.id, i);

          // Check if phone already exists using raw SQL
          let existing: any[] = [];
          try {
            const result = await db.execute(
              sql`SELECT id FROM customers WHERE primary_phone = ${primaryPhone} LIMIT 1`
            );
            existing = result.rows || [];
          } catch (e: any) {
            // If column doesn't exist, just continue
            if (e.message?.includes('primary_phone') || e.code === '42703') {
              // Column doesn't exist, skip duplicate check
            } else {
              throw e;
            }
          }

          if (existing.length > 0) {
            console.log(`    ⚠️  Skipping duplicate customer ${firstName} ${lastName}`);
            continue;
          }

          // Use raw SQL to insert customer (handles missing columns gracefully)
          const subLoc = subLocations[Math.floor(Math.random() * subLocations.length)];
          const wardName = wards[Math.floor(Math.random() * wards.length)];
          const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}@example.com`;
          const langPref = Math.random() > 0.5 ? "en" : "sw";
          const waterSource = ["tap", "borehole", "river"][Math.floor(Math.random() * 3)];
          const creditLim = (Math.random() * 5000).toFixed(2);
          const discountRt = Math.random() > 0.7 ? (Math.random() * 10).toFixed(2) : "0.00";
          const isSubsidy = Math.random() > 0.7;
          const verifStatus = Math.random() > 0.3 ? "verified" : "pending";
          const isNomad = Math.random() > 0.8;
          const custCategory = Math.random() > 0.7 ? "commercial" : "domestic";

          // Build INSERT query - try with all columns first, fallback to minimal if columns don't exist
          try {
            // Try full INSERT with all columns
            await db.execute(sql`
              INSERT INTO customers (
                first_name, last_name, primary_phone, account_number,
                customer_type, customer_category,
                zone_id, national_id, sub_location, ward, physical_address, email,
                language_preference, is_nomadic, water_source_preference,
                credit_limit, discount_rate, is_subsidy_eligible, verification_status
              )
              VALUES (
                ${firstName}, ${lastName}, ${primaryPhone}, ${accountNumber},
                'individual', ${custCategory},
                ${zone.id}, ${nationalId}, ${subLoc}, ${wardName}, ${subLoc} || ' Area', ${email},
                ${langPref}, ${isNomad}, ${waterSource},
                ${creditLim}, ${discountRt}, ${isSubsidy}, ${verifStatus}
              )
            `);
          } catch (insertError: any) {
            // If columns don't exist, try minimal INSERT
            if (insertError.message?.includes('column') || insertError.code === '42703') {
              console.log(`    ⚠️  Some columns missing, using minimal INSERT...`);
              await db.execute(sql`
                INSERT INTO customers (
                  first_name, last_name, primary_phone, account_number,
                  customer_type, customer_category
                )
                VALUES (
                  ${firstName}, ${lastName}, ${primaryPhone}, ${accountNumber},
                  'individual', ${custCategory}
                )
              `);
            } else {
              throw insertError;
            }
          }

          console.log(`    ✅ Created: ${firstName} ${lastName} (${accountNumber})`);
          totalCustomers++;

          // Small delay to avoid overwhelming the database
          await new Promise(resolve => setTimeout(resolve, 50));
        } catch (error: any) {
          if (error.message?.includes('unique') || error.message?.includes('duplicate')) {
            console.log(`    ⚠️  Skipping duplicate: ${error.message}`);
            continue;
          }
          console.error(`    ❌ Error creating customer: ${error.message}`);
        }
      }
    }

    console.log(`\n✅ Successfully created ${totalCustomers} customers across ${allZones.length} zones!`);
    console.log("\nSummary:");
    for (const zone of allZones) {
      try {
        const result = await db.execute(
          sql`SELECT COUNT(*) as count FROM customers WHERE zone_id = ${zone.id}`
        );
        const count = Number(result.rows[0]?.count || 0);
        console.log(`  ${zone.name}: ${count} customers`);
      } catch (e: any) {
        if (e.message?.includes('zone_id')) {
          const result = await db.execute(sql`SELECT COUNT(*) as count FROM customers`);
          const totalCount = Number(result.rows[0]?.count || 0);
          console.log(`  ${zone.name}: Unable to count (zone_id column missing). Total customers: ${totalCount}`);
          break;
        }
      }
    }

    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error populating customers:", error);
    console.error(error.stack);
    process.exit(1);
  }
}

populateZoneCustomers();

