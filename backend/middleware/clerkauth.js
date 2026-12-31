import { getAuth } from "@clerk/express";

export function canManage(req) {
  const { userId } = getAuth(req);
  const adminIds = (process.env.DROOSAK_ADMIN_IDS || "").split(",").map((id) => id.trim());
  return Boolean(userId && adminIds.includes(userId));
}

export function requireUser(req, res, next) {
  if (!getAuth(req).userId) return res.status(401).json({ message: "Sign in to continue." });
  next();
}

export function requireAdmin(req, res, next) {
  if (!canManage(req)) return res.status(403).json({ message: "Administrator access is required." });
  next();
}