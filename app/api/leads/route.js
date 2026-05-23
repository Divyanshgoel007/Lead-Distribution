import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Lead from "@/lib/models/Lead";
import Service from "@/lib/models/Service";
import { allocateLead } from "@/lib/services/allocationEngine";

// Fetch all leads (optional, useful for debugging)
export async function GET() {
  try {
    await dbConnect();
    const leads = await Lead.find({}).populate("serviceId").sort({ createdAt: -1 });
    return NextResponse.json({ success: true, leads });
  } catch (error) {
    console.error("Failed to fetch leads:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Submit a service enquiry and trigger allocation
export async function POST(request) {
  try {
    await dbConnect();

    const body = await request.json();
    const { customerName, phone, city, serviceId, description } = body;

    // Validate input fields
    if (!customerName || !phone || !city || !serviceId) {
      return NextResponse.json(
        { success: false, error: "Please fill in all required fields (Name, Phone, City, Service Type)." },
        { status: 400 }
      );
    }

    // Check if the service type actually exists
    const service = await Service.findById(serviceId);
    if (!service) {
      return NextResponse.json(
        { success: false, error: "Selected service type is invalid." },
        { status: 400 }
      );
    }

    // Check unique compound constraint: phone + serviceId (duplicates check)
    const existingLead = await Lead.findOne({ phone, serviceId });
    if (existingLead) {
      return NextResponse.json(
        { success: false, error: `A request for "${service.name}" with the phone number "${phone}" has already been submitted.` },
        { status: 400 }
      );
    }

    // Create the lead document
    let newLead;
    try {
      newLead = await Lead.create({
        customerName,
        phone,
        city,
        serviceId,
        description: description || "",
      });
    } catch (dbError) {
      // MongoDB index level unique check fallback
      if (dbError.code === 11000) {
        return NextResponse.json(
          { success: false, error: `A duplicate enquiry for this service and phone number already exists.` },
          { status: 400 }
        );
      }
      throw dbError;
    }

    // Trigger allocation engine (assign exactly 3 providers)
    let assignedProviders;
    try {
      assignedProviders = await allocateLead(newLead._id);
    } catch (allocationError) {
      // The allocation engine automatically deletes the lead and rolls back quota upon failure
      return NextResponse.json(
        { success: false, error: allocationError.message },
        { status: 422 } // Unprocessable Entity
      );
    }

    return NextResponse.json({
      success: true,
      message: "Lead created and allocated successfully!",
      lead: newLead,
      assignedProviders: assignedProviders.map(p => ({ id: p._id, name: p.name })),
    });

  } catch (error) {
    console.error("Failed to process lead allocation:", error);
    return NextResponse.json(
      { success: false, error: "An unexpected server error occurred." },
      { status: 500 }
    );
  }
}
