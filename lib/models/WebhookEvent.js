import mongoose from "mongoose";

const WebhookEventSchema = new mongoose.Schema({
  eventId: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  processed: {
    type: Boolean,
    required: true,
    default: false,
  },
  processedAt: {
    type: Date,
  },
});

export default mongoose.models.WebhookEvent || mongoose.model("WebhookEvent", WebhookEventSchema);
