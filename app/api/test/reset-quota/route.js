import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Provider from "@/lib/models/Provider";
import Lead from "@/lib/models/Lead";
import LeadAssignment from "@/lib/models/LeadAssignment";
import AllocationState from "@/lib/models/AllocationState";
import WebhookEvent from "@/lib/models/WebhookEvent";

export async function POST() {
  try {
    await dbConnect();

    // Reset all providers' usedQuota to 0
    await Provider.updateMany({}, { $set: { usedQuota: 0 } });

    // Clean up leads, assignments, and allocation states to allow fresh testing
    await Lead.deleteMany({});
    await LeadAssignment.deleteMany({});
    await AllocationState.deleteMany({});
    await WebhookEvent.deleteMany({});

    return NextResponse.json({
      success: true,
      message: "Database reset! All provider quotas set to 0, and all leads/assignments/events cleared.",
    });
  } catch (error) {
    console.error("Failed to reset provider quotas:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
