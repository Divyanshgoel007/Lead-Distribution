import mongoose from "mongoose";

const AllocationStateSchema = new mongoose.Schema({
  serviceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Service",
    required: true,
    unique: true,
  },
  lastAssignedIndex: {
    type: Number,
    required: true,
    default: -1,
  },
});

export default mongoose.models.AllocationState || mongoose.model("AllocationState", AllocationStateSchema);
