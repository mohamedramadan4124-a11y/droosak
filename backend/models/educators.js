import mongoose from "mongoose";

const educatorSchema = new mongoose.Schema({
  name: { type: String, trim: true, required: true, maxlength: 120 },
  subject: { type: String, trim: true, required: true, maxlength: 120 },
  image: { type: String, trim: true, match: /^https:\/\//i },
}, { timestamps: true });

export default mongoose.model("Educator", educatorSchema);