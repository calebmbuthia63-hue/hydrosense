import "dotenv/config";
import { storage } from "../storage";

async function seedSchemes() {
  try {
    console.log("Starting database seed...");
    
    const existingSchemes = await storage.getSchemes();
    if (existingSchemes.length > 0) {
      console.log(`Database already has ${existingSchemes.length} scheme(s). Skipping seed.`);
      process.exit(0);
    }

    console.log("Creating schemes...");
    
    // Create schemes
    const katiluScheme = await storage.createScheme({ name: "Katilu Scheme" });
    console.log("✅ Created Katilu Scheme (ID:", katiluScheme.id, ")");
    
    const lokoriScheme = await storage.createScheme({ name: "Lokori Scheme" });
    console.log("✅ Created Lokori Scheme (ID:", lokoriScheme.id, ")");
    
    const kakumaScheme = await storage.createScheme({ name: "Kakuma Scheme" });
    console.log("✅ Created Kakuma Scheme (ID:", kakumaScheme.id, ")");
    
    const lakeZoneScheme = await storage.createScheme({ name: "Lake Zone Scheme" });
    console.log("✅ Created Lake Zone Scheme (ID:", lakeZoneScheme.id, ")");
    
    const lorugumScheme = await storage.createScheme({ name: "Lorugum Scheme" });
    console.log("✅ Created Lorugum Scheme (ID:", lorugumScheme.id, ")");

    // Create zones for Katilu Scheme
    console.log("\nCreating zones for Katilu Scheme...");
    await storage.createZone({ schemeId: katiluScheme.id, name: "Katilu Center Zone", slaHours: 72 });
    await storage.createZone({ schemeId: katiluScheme.id, name: "Lopur Zone", slaHours: 72 });
    await storage.createZone({ schemeId: katiluScheme.id, name: "Korinyang Zone", slaHours: 72 });
    await storage.createZone({ schemeId: katiluScheme.id, name: "Lokapel Zone", slaHours: 72 });
    await storage.createZone({ schemeId: katiluScheme.id, name: "Kalemngorok Zone", slaHours: 72 });
    console.log("✅ Created 5 zones for Katilu Scheme");

    // Create zones for Lokori Scheme
    console.log("\nCreating zones for Lokori Scheme...");
    await storage.createZone({ schemeId: lokoriScheme.id, name: "Lokori Center Zone", slaHours: 72 });
    console.log("✅ Created 1 zone for Lokori Scheme");

    // Create zones for Kakuma Scheme
    console.log("\nCreating zones for Kakuma Scheme...");
    await storage.createZone({ schemeId: kakumaScheme.id, name: "Gold Zone", slaHours: 72 });
    console.log("✅ Created 1 zone for Kakuma Scheme");

    // Create zones for Lake Zone Scheme
    console.log("\nCreating zones for Lake Zone Scheme...");
    await storage.createZone({ schemeId: lakeZoneScheme.id, name: "Nachukui Zone", slaHours: 72 });
    await storage.createZone({ schemeId: lakeZoneScheme.id, name: "Lowoarengak Zone", slaHours: 72 });
    console.log("✅ Created 2 zones for Lake Zone Scheme");

    // Create zones for Lorugum Scheme
    console.log("\nCreating zones for Lorugum Scheme...");
    await storage.createZone({ schemeId: lorugumScheme.id, name: "Nadapal Zone", slaHours: 72 });
    console.log("✅ Created 1 zone for Lorugum Scheme");

    console.log("\n🎉 Database seeded successfully!");
    console.log("Total: 5 schemes, 10 zones");
    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error seeding database:", error);
    console.error(error.stack);
    process.exit(1);
  }
}

seedSchemes();

