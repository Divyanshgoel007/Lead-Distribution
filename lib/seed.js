const mongoose = require("mongoose");
const path = require("path");

// Load environment variables from .env.local
require("dotenv").config({ path: path.resolve(process.cwd(), ".env.local") });

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error("Error: MONGODB_URI is not defined in .env.local");
  process.exit(1);
}

// Inline schema definitions to avoid import issues outside Next.js ESM compilation
const ServiceSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
});

const ProviderSchema = new mongoose.Schema({
  name: { type: String, required: true },
  monthlyQuota: { type: Number, required: true, default: 10 },
  usedQuota: { type: Number, required: true, default: 0 },
  active: { type: Boolean, required: true, default: true },
  createdAt: { type: Date, default: Date.now },
});

const Service = mongoose.models.Service || mongoose.model("Service", ServiceSchema);
const Provider = mongoose.models.Provider || mongoose.model("Provider", ProviderSchema);

async function seed() {
  console.log("Connecting to MongoDB...");
  await mongoose.connect(MONGODB_URI);
  console.log("Connected successfully!");

  // Clear existing services & providers
  console.log("Clearing collections...");
  await Service.deleteMany({});
  await Provider.deleteMany({});
  
  // Clear leads and allocations
  if (mongoose.connection.collections["leads"]) {
    await mongoose.connection.collections["leads"].deleteMany({});
  }
  if (mongoose.connection.collections["leadassignments"]) {
    await mongoose.connection.collections["leadassignments"].deleteMany({});
  }
  if (mongoose.connection.collections["allocationstates"]) {
    await mongoose.connection.collections["allocationstates"].deleteMany({});
  }
  if (mongoose.connection.collections["webhookevents"]) {
    await mongoose.connection.collections["webhookevents"].deleteMany({});
  }

  console.log("Seeding services...");
  const services = [
    { name: "Service 1" },
    { name: "Service 2" },
    { name: "Service 3" }
  ];
  const seededServices = await Service.insertMany(services);
  console.log(`Seeded ${seededServices.length} services.`);

  console.log("Seeding providers...");
  const providers = [];
  for (let i = 1; i <= 8; i++) {
    providers.push({
      name: `Provider ${i}`,
      monthlyQuota: 10,
      usedQuota: 0,
      active: true
    });
  }
  const seededProviders = await Provider.insertMany(providers);
  console.log(`Seeded ${seededProviders.length} providers.`);

  console.log("Database seeded successfully!");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seeding failed:", err);
  process.exit(1);
});
