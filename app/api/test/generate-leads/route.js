import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Service from "@/lib/models/Service";
import Lead from "@/lib/models/Lead";
import { allocateLead } from "@/lib/services/allocationEngine";

export async function POST() {
  try {
    await dbConnect();

    // Fetch the 3 services
    const services = await Service.find({}).sort({ name: 1 });
    if (services.length === 0) {
      return NextResponse.json(
        { success: false, error: "No services found in database. Please seed the database first." },
        { status: 400 }
      );
    }

    const leadsToCreate = [];
    const timestamp = Date.now().toString().slice(-4); // to ensure unique phone numbers across test runs

    for (let i = 1; i <= 10; i++) {
      const serviceIndex = (i - 1) % services.length;
      leadsToCreate.push({
        customerName: `Test Customer ${i}`,
        phone: `+1555800${timestamp}${i}`,
        city: ["New York", "San Francisco", "Chicago", "Austin", "Seattle", "Miami"][i % 6],
        serviceId: services[serviceIndex]._id,
        description: `Bulk-generated lead ${i} for service "${services[serviceIndex].name}"`,
      });
    }

    // Fire all allocations concurrently to test concurrency safety
    const results = await Promise.allSettled(
      leadsToCreate.map(async (leadData) => {
        // 1. Create Lead document
        const lead = await Lead.create(leadData);
        // 2. Allocate providers
        const assigned = await allocateLead(lead._id);
        return {
          customerName: lead.customerName,
          phone: lead.phone,
          service: services.find(s => s._id.toString() === lead.serviceId.toString())?.name || "Unknown",
          assignedProviders: assigned.map(p => p.name),
        };
      })
    );

    const succeeded = [];
    const failed = [];

    results.forEach((res, index) => {
      if (res.status === "fulfilled") {
        succeeded.push(res.value);
      } else {
        failed.push({
          customerName: leadsToCreate[index].customerName,
          error: res.reason?.message || "Unknown error",
        });
      }
    });

    return NextResponse.json({
      success: true,
      summary: {
        total: 10,
        succeededCount: succeeded.length,
        failedCount: failed.length,
      },
      succeeded,
      failed,
    });

  } catch (error) {
    console.error("Bulk lead generation failed:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
