import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Provider from "@/lib/models/Provider";
import LeadAssignment from "@/lib/models/LeadAssignment";
import Lead from "@/lib/models/Lead";
import Service from "@/lib/models/Service"; // Required to populate Lead service details

export async function GET() {
  try {
    await dbConnect();

    // Fetch all providers
    const providers = await Provider.find({}).sort({ name: 1 });

    // For each provider, fetch their assignments and populated leads
    const dashboardData = await Promise.all(
      providers.map(async (provider) => {
        const assignments = await LeadAssignment.find({ providerId: provider._id })
          .populate({
            path: "leadId",
            populate: { path: "serviceId", select: "name" },
          })
          .sort({ assignedAt: -1 });

        // Filter out any assignments where the lead document was deleted
        const activeAssignments = assignments.filter((a) => a.leadId != null);

        const assignedLeadsList = activeAssignments.map((a) => ({
          assignmentId: a._id,
          assignedAt: a.assignedAt,
          leadId: a.leadId._id,
          customerName: a.leadId.customerName,
          phone: a.leadId.phone,
          city: a.leadId.city,
          serviceName: a.leadId.serviceId?.name || "Unknown",
          description: a.leadId.description,
        }));

        return {
          _id: provider._id,
          name: provider.name,
          monthlyQuota: provider.monthlyQuota,
          usedQuota: provider.usedQuota,
          active: provider.active,
          assignedLeadsCount: assignedLeadsList.length,
          assignedLeads: assignedLeadsList,
        };
      })
    );

    return NextResponse.json({ success: true, providers: dashboardData });
  } catch (error) {
    console.error("Failed to fetch dashboard provider data:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
