import Educator from "../models/educators.js";
import Lecture from "../models/lectures.js";

export async function listEducators(_req, res) {
  const educators = await Educator.find().sort({ name: 1 }).select("name subject image").lean();
  res.json(educators);
}

export async function saveEducator(req, res) {
  const { name, subject, image } = req.body || {};
  if (typeof name !== "string" || !name.trim() || typeof subject !== "string" || !subject.trim()) {
    return res.status(400).json({ message: "Enter a name and subject for the educator." });
  }
  const fields = { name, subject, image: image || undefined };

  if (!req.params.id) {
    const educator = await Educator.create(fields);
    return res.status(201).json(educator);
  }

  const update = { $set: fields };
  if (!image) update.$unset = { image: 1 };
  const educator = await Educator.findByIdAndUpdate(req.params.id, update, {
    returnDocument: "after",
    runValidators: true,
  });
  if (!educator) return res.status(404).json({ message: "Educator not found." });
  res.json(educator);
}

export async function deleteEducator(req, res) {
  if (await Lecture.exists({ educatorId: req.params.id })) {
    return res.status(409).json({ message: "Delete or reassign this educator's lectures first." });
  }
  const educator = await Educator.findByIdAndDelete(req.params.id);
  if (!educator) return res.status(404).json({ message: "Educator not found." });
  res.sendStatus(204);
}
