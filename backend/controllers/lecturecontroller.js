import { randomInt } from "node:crypto";
import { getAuth } from "@clerk/express";
import Lecture from "../models/lectures.js";
import Educator from "../models/educators.js";

const publicFields = "title description educatorId";

function generateCodes() {
  const codes = new Set();
  while (codes.size < 50) {
    const first = String(randomInt(100_000_000)).padStart(8, "0");
    const second = String(randomInt(100_000_000)).padStart(8, "0");
    codes.add(first + second);
  }
  return [...codes];
}

function normalizeVideoUrl(value) {
  if (typeof value !== "string") return null;
  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  if (url.protocol !== "https:") return null;
  const path = url.pathname.split("/");
  let id;
  if (url.hostname === "youtu.be") {
    id = path[1];
  } else if (["youtube.com", "www.youtube.com", "m.youtube.com", "www.youtube-nocookie.com"].includes(url.hostname)) {
    if (path[1] === "watch") id = url.searchParams.get("v");
    if (["embed", "shorts", "live"].includes(path[1])) id = path[2];
  }

  return /^[\w-]{11}$/.test(id || "") ? `https://www.youtube-nocookie.com/embed/${id}` : null;
}

export async function getLectures(req, res) {
  const filter = typeof req.query.educatorId === "string" ? { educatorId: req.query.educatorId } : {};
  res.json(await Lecture.find(filter).select(publicFields).sort({ createdAt: -1 }).lean());
}

export async function saveLecture(req, res) {
  const { title, description, educatorId, videoUrl } = req.body || {};
  if (typeof title !== "string" || !title.trim()) {
    return res.status(400).json({ message: "Enter a lecture title." });
  }
  if (typeof educatorId !== "string" || !await Educator.exists({ _id: educatorId })) {
    return res.status(400).json({ message: "Choose an existing educator." });
  }

  const fields = { title, description, educatorId };
  if (videoUrl || !req.params.id) {
    fields.videoUrl = normalizeVideoUrl(videoUrl);
    if (!fields.videoUrl) return res.status(400).json({ message: "Enter a valid HTTPS YouTube link." });
  }

  if (!req.params.id) {
    const lecture = await Lecture.create({ ...fields, codes: generateCodes() });
    return res.status(201).json({ _id: lecture.id, title: lecture.title, educatorId: lecture.educatorId });
  }

  const lecture = await Lecture.findByIdAndUpdate(req.params.id, fields, {
    returnDocument: "after",
    runValidators: true,
  }).select(publicFields);

  if (!lecture) return res.status(404).json({ message: "Lecture not found." });
  res.json(lecture);
}

export async function deleteLecture(req, res) {
  const lecture = await Lecture.findByIdAndDelete(req.params.id);
  if (!lecture) return res.status(404).json({ message: "Lecture not found." });
  res.sendStatus(204);
}

export async function exportCodes(req, res) {
  // Backfill lectures created before codes were stored, without changing existing batches.
  await Lecture.updateOne({ _id: req.params.id, "codes.0": { $exists: false } }, {
    $set: { codes: generateCodes() },
  });

  const lecture = await Lecture.findById(req.params.id).select("title +codes +claims").lean();
  if (!lecture) return res.status(404).json({ message: "Lecture not found." });
  const used = new Set(lecture.claims?.map((claim) => claim.code));
  res.set("Cache-Control", "no-store").json({
    lectureId: lecture._id,
    title: lecture.title,
    codes: lecture.codes.filter((code) => !used.has(code)),
    usedCodes: [...used],
  });
}

export async function addCodes(req, res) {
  const codes = generateCodes();
  const result = await Lecture.updateOne({ _id: req.params.id }, { $push: { codes: { $each: codes } } });
  if (!result.matchedCount) return res.status(404).json({ message: "Lecture not found." });
  res.status(201).json({ added: codes.length });
}

function ownsLecture(lectureId, userId) {
  return Lecture.exists({ _id: lectureId, "claims.userId": userId });
}

async function findVideoUrl(lectureId) {
  const lecture = await Lecture.findById(lectureId).select("+videoUrl").lean();
  return normalizeVideoUrl(lecture?.videoUrl);
}

export async function getVideo(req, res) {
  const { userId } = getAuth(req);
  const videoUrl = await ownsLecture(req.params.id, userId) ? await findVideoUrl(req.params.id) : null;
  res.set("Cache-Control", "no-store").json({ videoUrl });
}

export async function unlockLecture(req, res) {
  const { id } = req.params;
  const { userId } = getAuth(req);
  const { code } = req.body || {};
  if (typeof code !== "string" || !/^\d{16}$/.test(code)) {
    return res.status(400).json({ message: "Enter a 16-digit access code." });
  }

  // Check the video first so a broken lecture never uses up a student's code.
  const videoUrl = await findVideoUrl(id);
  if (!videoUrl) return res.status(404).json({ message: "This lecture is not available." });

  // One atomic update: an unused code, and a student who has not already unlocked this lecture.
  const claim = await Lecture.updateOne({
    _id: id,
    codes: code,
    "claims.code": { $ne: code },
    "claims.userId": { $ne: userId },
  }, { $push: { claims: { code, userId } } });

  if (!claim.modifiedCount && !await ownsLecture(id, userId)) {
    return res.status(403).json({ message: "This code is incorrect or has already been used." });
  }
  res.set("Cache-Control", "no-store").json({ videoUrl });
}
