import path from "node:path";
import express from "express";
import cors from "cors";
import { clerkMiddleware } from "@clerk/express";
import { clerkWebhook } from "./controllers/webhooks.js";
import educatorRouter from "./routes/educatorRoutes.js";
import lectureRouter from "./routes/lectureroutes.js";
import { canManage } from "./middleware/clerkauth.js";

export function createApp({ staticDir } = {}) {
  const app = express();
  const frontendOrigins = (process.env.FRONTEND_ORIGIN || "http://localhost:5173").split(",").map((origin) => origin.trim());
  app.use(cors({ origin: frontendOrigins }));
  app.post("/clerk", express.raw({ type: "application/json" }), clerkWebhook);
  app.use(express.json());
  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

  const api = express.Router();
  api.use(clerkMiddleware({ authorizedParties: frontendOrigins, jwtKey: process.env.CLERK_JWT_KEY, enableHandshake: false }));
  api.get("/session", (req, res) => res.json({ canManage: canManage(req) }));
  api.use("/educator", educatorRouter);
  api.use("/lectures", lectureRouter);
  api.use((_req, res) => res.status(404).json({ message: "Not found." }));
  app.use("/api", api);

  if (staticDir) {
    app.use(express.static(staticDir));
    // Let React Router handle page addresses, but keep missing files as 404s.
    app.get("/{*page}", (req, res, next) => {
      if (path.extname(req.path)) return next();
      res.sendFile("index.html", { root: staticDir });
    });
  }

  app.use((error, _req, res, next) => {
    if (res.headersSent) return next(error);
    if (["ValidationError", "CastError"].includes(error.name)) {
      return res.status(400).json({ message: "Check the submitted fields." });
    }
    if (error.code === 11000) return res.status(409).json({ message: "That record already exists." });
    if (error.status >= 400 && error.status < 500) {
      return res.status(error.status).json({ message: "Invalid request." });
    }
    console.error(error.name);
    res.status(500).json({ message: "The server could not complete the request." });
  });

  return app;
}
