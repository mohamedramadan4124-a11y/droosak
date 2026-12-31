import mongoose from "mongoose";

const claimSchema = new mongoose.Schema({
  code: { type: String, required: true },
  userId: { type: String, required: true },
  claimedAt: { type: Date, default: Date.now },
}, { _id: false });

const lectureSchema = new mongoose.Schema({
  title: { type: String, trim: true, required: true, maxlength: 160 },
  description: { type: String, trim: true, maxlength: 2000 },
  videoUrl: { type: String, required: true, select: false },
  educatorId: { type: String, required: true, index: true },
  codes: { type: [String], select: false, default: undefined },
  // Each claim ties one code to the first student who used it.
  claims: { type: [claimSchema], select: false, default: undefined },
}, { timestamps: true });

export default mongoose.model("Lecture", lectureSchema);
