import mongoose from "mongoose";

const LeadSchema = new mongoose.Schema({
  customerName: {
    type: String,
    required: true,
    trim: true,
  },
  phone: {
    type: String,
    required: true,
    trim: true,
  },
  city: {
    type: String,
    required: true,
    trim: true,
  },
  serviceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Service",
    required: true,
  },
  description: {
    type: String,
    trim: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Enforce UNIQUE compound database constraint at the MongoDB index level
LeadSchema.index({ phone: 1, serviceId: 1 }, { unique: true });

export default mongoose.models.Lead || mongoose.model("Lead", LeadSchema);
