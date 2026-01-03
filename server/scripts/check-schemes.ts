import "dotenv/config";
import { storage } from "../storage";

async function checkSchemes() {
  try {
    console.log("Checking for schemes in database...");
    
    const schemes = await storage.getSchemes();
    
    if (schemes.length === 0) {
      console.log("❌ No schemes found in database");
      console.log("\nTo seed the database, run:");
      console.log("  npm run seed");
      console.log("\nOr use the API endpoint:");
      console.log("  POST http://localhost:3000/api/seed");
      process.exit(1);
    } else {
      console.log(`✅ Found ${schemes.length} scheme(s):`);
      schemes.forEach((scheme, index) => {
        console.log(`  ${index + 1}. ${scheme.name} (ID: ${scheme.id})`);
      });
      
      // Check zones for each scheme
      console.log("\nChecking zones...");
      for (const scheme of schemes) {
        const zones = await storage.getZonesByScheme(scheme.id);
        console.log(`  ${scheme.name}: ${zones.length} zone(s)`);
        zones.forEach(zone => {
          console.log(`    - ${zone.name} (ID: ${zone.id})`);
        });
      }
      
      console.log("\n✅ Database is properly seeded!");
      process.exit(0);
    }
  } catch (error: any) {
    console.error("❌ Error checking schemes:", error.message);
    if (error.code === '42P01') {
      console.error("\n⚠️  The 'schemes' table doesn't exist!");
      console.error("Please run the SQL script in Supabase or run: npm run db:push");
    }
    process.exit(1);
  }
}

checkSchemes();

