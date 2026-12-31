import dotenv from "dotenv";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.js";
import connectDB from "./config/db.js";

dotenv.config({
  path: [
    fileURLToPath(new URL(".env.local", import.meta.url)),
    fileURLToPath(new URL(".env", import.meta.url)),
    // The frontend file supplies the shared Clerk publishable key.
    fileURLToPath(new URL("../.env.local", import.meta.url)),
  ],
  quiet: true,
});

process.env.CLERK_PUBLISHABLE_KEY ||= process.env.VITE_CLERK_PUBLISHABLE_KEY || "";

const missing = ["CLERK_PUBLISHABLE_KEY", "CLERK_SECRET_KEY"].filter((name) => !process.env[name]);
if (!process.env.MONGODB_URI && !process.env.MONGO_URI) missing.push("MONGODB_URI");

if (missing.length) {
  console.error(`Missing settings: ${missing.join(", ")}. See backend/.env.example.`);
  process.exitCode = 1;
} else {
  if (!process.env.DROOSAK_ADMIN_IDS) {
    console.warn("DROOSAK_ADMIN_IDS is empty, so nobody can open Manage. That page shows your account ID.");
  }
  await start();
}

async function start() {
  try {
    await connectDB();
  } catch {
    console.error("Could not connect to MongoDB. Check the connection settings.");
    process.exitCode = 1;
    return;
  }
  const dist = fileURLToPath(new URL("../dist", import.meta.url));
  const staticDir = process.env.NODE_ENV === "production" && existsSync(dist) ? dist : undefined;
  createApp({ staticDir }).listen(process.env.PORT || 5000, () => console.log("Droosak API is ready"));
}
