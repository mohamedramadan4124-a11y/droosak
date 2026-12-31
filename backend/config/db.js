import mongoose from "mongoose";

export default function connectDB() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!uri) throw new Error("Missing MongoDB URI");
  return mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
}