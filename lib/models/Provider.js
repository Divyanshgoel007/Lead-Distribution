import mongoose from "mongoose";

const ProviderSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  monthlyQuota: {
    type: Number,
    required: true,
    default: 10,
  },
  usedQuota: {
    type: Number,
    required: true,
    default: 0,
    min: 0,
  },
  active: {
    type: Boolean,
    required: true,
    default: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.models.Provider || mongoose.model("Provider", ProviderSchema);
