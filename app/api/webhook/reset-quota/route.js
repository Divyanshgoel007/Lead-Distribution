import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Provider from "@/lib/models/Provider";
import WebhookEvent from "@/lib/models/WebhookEvent";

export async function POST(request) {
  try {
    await dbConnect();

    const body = await request.json();
    const { eventId, providerId } = body;

    if (!eventId) {
      return NextResponse.json(
        { success: false, error: "Missing required parameter: eventId" },
        { status: 400 }
      );
    }

    // Check if the event has already been processed (Idempotency Check)
    const existingEvent = await WebhookEvent.findOne({ eventId });
    if (existingEvent) {
      return NextResponse.json({
        success: true,
        message: "Webhook event already processed (idempotency preserved).",
        eventId,
        alreadyProcessed: true,
      });
    }

    // Record the webhook event to prevent race conditions
    // Using atomic create to prevent concurrent identical eventId inserts
    let eventRecord;
    try {
      eventRecord = await WebhookEvent.create({
        eventId,
        processed: true,
        processedAt: new Date(),
      });
    } catch (dbError) {
      if (dbError.code === 11000) {
        // Event was inserted concurrently
        return NextResponse.json({
          success: true,
          message: "Webhook event already processed (idempotency preserved).",
          eventId,
          alreadyProcessed: true,
        });
      }
      throw dbError;
    }

    // Perform quota reset operation
    let resetResult;
    if (providerId) {
      // Reset a specific provider's used quota
      const provider = await Provider.findById(providerId);
      if (!provider) {
        // Rollback event record if provider does not exist so it can be retried with a correct payload
        await WebhookEvent.deleteOne({ eventId });
        return NextResponse.json(
          { success: false, error: `Provider with ID ${providerId} not found.` },
          { status: 404 }
        );
      }

      await Provider.updateOne({ _id: providerId }, { $set: { usedQuota: 0 } });
      resetResult = `Quota reset successfully for provider "${provider.name}".`;
    } else {
      // Reset quota for ALL providers
      await Provider.updateMany({}, { $set: { usedQuota: 0 } });
      resetResult = "Quotas reset successfully for all providers.";
    }

    return NextResponse.json({
      success: true,
      message: resetResult,
      eventId,
      alreadyProcessed: false,
    });

  } catch (error) {
    console.error("Failed to process webhook event:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
