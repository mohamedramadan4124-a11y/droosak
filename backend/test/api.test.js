import assert from "node:assert/strict";
import { createSign, generateKeyPairSync, randomBytes } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, beforeEach, test } from "node:test";
import mongoose from "mongoose";
import { createApp } from "../app.js";
import Educator from "../models/educators.js";
import Lecture from "../models/lectures.js";

// Every run uses its own throwaway database. It never reads the MONGODB_URI setting.
const server = process.env.TEST_MONGODB_SERVER || "mongodb://127.0.0.1:27017";
const databaseName = `droosak_test_${randomBytes(6).toString("hex")}`;
const origin = "http://localhost:5173";
const videoUrl = "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ";

// Sign test sessions locally, so the real Clerk middleware runs without a Clerk account.
const keys = generateKeyPairSync("rsa", { modulusLength: 2048 });
Object.assign(process.env, {
  FRONTEND_ORIGIN: origin,
  CLERK_PUBLISHABLE_KEY: `pk_test_${Buffer.from("example.clerk.accounts.dev$").toString("base64")}`,
  CLERK_SECRET_KEY: "sk_test_placeholder",
  CLERK_JWT_KEY: keys.publicKey.export({ type: "spki", format: "pem" }),
  DROOSAK_ADMIN_IDS: "user_admin",
});

function tokenFor(userId) {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const content = `${encode({ alg: "RS256", typ: "JWT", kid: "test" })}.${encode({
    iss: "https://example.clerk.accounts.dev", sub: userId, sid: "sess_test", azp: origin, iat: now - 5, nbf: now - 5, exp: now + 300,
  })}`;
  return `${content}.${createSign("RSA-SHA256").update(content).sign(keys.privateKey, "base64url")}`;
}

let listener;
let baseUrl;
let staticDir;

async function call(route, { user, method = "GET", body } = {}) {
  const headers = {};
  if (user) headers.Authorization = `Bearer ${tokenFor(user)}`;
  if (body) headers["Content-Type"] = "application/json";
  const response = await fetch(`${baseUrl}${route}`, { method, headers, body: body && JSON.stringify(body) });
  const text = await response.text();
  let data = text;
  try { data = JSON.parse(text); } catch { /* Not JSON. */ }
  return { status: response.status, data };
}

const unlock = (lectureId, user, code) => call(`/api/lectures/${lectureId}/unlock`, { user, method: "POST", body: { code } });

async function createLecture() {
  const educator = await call("/api/educator", { user: "user_admin", method: "POST", body: { name: "Mona", subject: "Physics" } });
  assert.equal(educator.status, 201);
  const lecture = await call("/api/lectures", {
    user: "user_admin", method: "POST",
    body: { title: "Motion", description: "", educatorId: educator.data._id, videoUrl: "https://youtu.be/dQw4w9WgXcQ" },
  });
  assert.equal(lecture.status, 201);
  const { data } = await call(`/api/lectures/${lecture.data._id}/codes`, { user: "user_admin" });
  return { id: lecture.data._id, educatorId: educator.data._id, codes: data.codes };
}

before(async () => {
  await mongoose.connect(server, { dbName: databaseName, serverSelectionTimeoutMS: 5000 });
  staticDir = await mkdtemp(path.join(tmpdir(), "droosak-"));
  await writeFile(path.join(staticDir, "index.html"), "<title>Droosak</title>");
  listener = createApp({ staticDir }).listen(0, "127.0.0.1");
  await new Promise((resolve) => listener.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${listener.address().port}`;
});

beforeEach(() => Promise.all([Educator.deleteMany(), Lecture.deleteMany()]));

after(async () => {
  listener?.close();
  if (mongoose.connection.name === databaseName) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (staticDir) await rm(staticDir, { recursive: true });
});

test("a code belongs to the first student who uses it", async () => {
  const { id, codes } = await createLecture();
  assert.equal(codes.length, 50);
  assert.deepEqual(await unlock(id, "user_a", codes[0]), { status: 200, data: { videoUrl } });
  assert.equal((await unlock(id, "user_b", codes[0])).status, 403);
  assert.equal((await unlock(id, "user_b", codes[1])).status, 200);
});

test("a student can rewatch, and a second code is not used up", async () => {
  const { id, codes } = await createLecture();
  const watch = (user) => call(`/api/lectures/${id}/video`, { user });
  assert.equal((await watch("user_a")).data.videoUrl, null);
  await unlock(id, "user_a", codes[0]);
  assert.equal((await watch("user_a")).data.videoUrl, videoUrl);
  assert.equal((await watch("user_b")).data.videoUrl, null);
  assert.equal((await unlock(id, "user_a", codes[0])).status, 200);
  assert.equal((await unlock(id, "user_a", codes[1])).status, 200);
  assert.equal((await unlock(id, "user_b", codes[1])).status, 200);
});

test("only one of many simultaneous students gets a code", async () => {
  const { id, codes } = await createLecture();
  const results = await Promise.all(Array.from({ length: 20 }, (_, index) => unlock(id, `user_${index}`, codes[0])));
  assert.equal(results.filter(({ status }) => status === 200).length, 1);
  assert.equal(results.filter(({ status }) => status === 403).length, 19);
});

test("wrong, malformed and other lectures' codes are refused", async () => {
  const first = await createLecture();
  const second = await createLecture();
  assert.equal((await unlock(first.id, "user_a", second.codes[0])).status, 403);
  assert.equal((await unlock(first.id, "user_a", "123")).status, 400);
  assert.equal((await unlock(first.id, "user_a", { $ne: "" })).status, 400);
  assert.equal((await unlock(first.id, undefined, first.codes[0])).status, 401);
});

test("a lecture with a broken video does not use up a code", async () => {
  const { id, codes } = await createLecture();
  await Lecture.updateOne({ _id: id }, { videoUrl: "broken" });
  assert.equal((await unlock(id, "user_a", codes[0])).status, 404);
  const exported = await call(`/api/lectures/${id}/codes`, { user: "user_admin" });
  assert.equal(exported.data.usedCodes.length, 0);
});

test("admins can add codes and see which are used", async () => {
  const { id, codes } = await createLecture();
  await unlock(id, "user_a", codes[0]);
  assert.equal((await call(`/api/lectures/${id}/codes`, { user: "user_admin", method: "POST" })).status, 201);
  const { data } = await call(`/api/lectures/${id}/codes`, { user: "user_admin" });
  assert.equal(data.codes.length, 99);
  assert.deepEqual(data.usedCodes, [codes[0]]);
});

test("management is limited to admins", async () => {
  const { id, educatorId } = await createLecture();
  const requests = [
    ["/api/educator", "POST"], [`/api/educator/${educatorId}`, "PUT"], [`/api/educator/${educatorId}`, "DELETE"],
    ["/api/lectures", "POST"], [`/api/lectures/${id}`, "PUT"], [`/api/lectures/${id}`, "DELETE"],
    [`/api/lectures/${id}/codes`, "GET"], [`/api/lectures/${id}/codes`, "POST"],
  ];
  for (const [route, method] of requests) {
    assert.equal((await call(route, { method })).status, 401, `${method} ${route} signed out`);
    assert.equal((await call(route, { method, user: "user_a" })).status, 403, `${method} ${route} student`);
  }
  assert.equal((await call("/api/session", { user: "user_admin" })).data.canManage, true);
  assert.equal((await call("/api/session", { user: "user_a" })).data.canManage, false);
});

test("the public catalog never includes videos or codes", async () => {
  await createLecture();
  const { data } = await call("/api/lectures");
  assert.deepEqual(Object.keys(data[0]).sort(), ["_id", "description", "educatorId", "title"]);
});

test("an educator with lectures cannot be deleted", async () => {
  const { id, educatorId } = await createLecture();
  const remove = (route) => call(route, { user: "user_admin", method: "DELETE" });
  assert.equal((await remove(`/api/educator/${educatorId}`)).status, 409);
  assert.equal((await remove(`/api/lectures/${id}`)).status, 204);
  assert.equal((await remove(`/api/educator/${educatorId}`)).status, 204);
});

test("the server hosts the website and its page addresses", async () => {
  assert.match((await call("/")).data, /Droosak/);
  assert.match((await call("/educators/123")).data, /Droosak/);
  assert.equal((await call("/assets/missing.js")).status, 404);
  assert.equal((await call("/api/missing")).status, 404);
  assert.deepEqual(await call("/api/health"), { status: 200, data: { status: "ok" } });
});

test("editing returns the new details and keeps the video, codes and claims", async () => {
  const { id, educatorId, codes } = await createLecture();
  await unlock(id, "user_a", codes[0]);
  const edit = (route, body) => call(route, { user: "user_admin", method: "PUT", body });

  const educator = await edit(`/api/educator/${educatorId}`, { name: "Mona Ali", subject: "Maths", image: "" });
  assert.equal(educator.data.name, "Mona Ali");
  const lecture = await edit(`/api/lectures/${id}`, { title: "Forces", description: "New", educatorId, videoUrl: "" });
  assert.equal(lecture.data.title, "Forces");

  assert.equal((await call(`/api/lectures/${id}/video`, { user: "user_a" })).data.videoUrl, videoUrl);
  assert.equal((await call(`/api/lectures/${id}/codes`, { user: "user_admin" })).data.codes.length, 49);
  assert.equal((await edit("/api/lectures/not-an-id", { title: "X", educatorId })).status, 400);
});
