import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Service from "@/lib/models/Service";

export async function GET() {
  try {
    await dbConnect();
    const services = await Service.find({}).sort({ name: 1 });
    return NextResponse.json({ success: true, services });
  } catch (error) {
    console.error("Failed to fetch services:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
