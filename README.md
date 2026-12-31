# Droosak

![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=flat-square&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)

A learning platform where anyone can browse lectures, and students unlock each video with a single-use access code.

A shared code would let anyone in. Droosak ties every code to the first student who uses it, and checks access on the server.

![Droosak home page with a list of educators](docs/home.png)

## Features

- Public catalog of educators and their lectures
- Sign-in with Clerk
- 16-digit access codes, 50 generated per lecture, each usable by one student
- Students can rewatch an unlocked lecture without entering the code again
- Admin page to manage educators and lectures and to download used and unused codes

![Lectures by one educator](docs/lectures.png)

*Screenshots use the built-in demo catalog with fictional educators.*

## Tech stack

| Part | Built with |
|---|---|
| Website | React 19, React Router, Tailwind CSS, Vite |
| API | Node.js, Express 5 |
| Database | MongoDB with Mongoose |
| Accounts | Clerk |
| Tests and hosting | Node.js test runner, Docker |

## How it works

```mermaid
flowchart LR
  B[React website] -->|Clerk session token| A[Express API]
  A --> M[(MongoDB)]
  C[Clerk] -->|Signed webhook| A
```

- **One code, one student.** Unlocking is a single atomic MongoDB update, so two students cannot claim the same code at the same time.
- **Private fields stay private.** Video links, codes and claims are left out of queries by default, so the public catalog does not return them.
- **Server-side permissions.** Admin routes check the signed-in Clerk user against `DROOSAK_ADMIN_IDS`.

### API

| Method | Path | Access |
|---|---|---|
| GET | `/api/health` | Public |
| GET | `/api/session` | Public; reports whether the caller is an admin |
| GET | `/api/educator` | Public |
| POST, PUT, DELETE | `/api/educator`, `/api/educator/:id` | Admin |
| GET | `/api/lectures` | Public |
| POST, PUT, DELETE | `/api/lectures`, `/api/lectures/:id` | Admin |
| GET, POST | `/api/lectures/:id/codes` | Admin; download or add codes |
| POST | `/api/lectures/:id/unlock` | Signed in; redeem a code |
| GET | `/api/lectures/:id/video` | Signed in; returns the video only if unlocked |

## Run locally

Use Node.js 22.13+ and a running MongoDB instance.

1. Run `npm ci` and `npm --prefix backend ci`.
2. Copy `.env.example` to `.env.local` and `backend/.env.example` to `backend/.env.local` if those local files do not already exist. Enter the Clerk keys for the same application in both files and set the MongoDB URI in the backend file.
3. Add the Clerk user ID of each administrator to `DROOSAK_ADMIN_IDS` in the backend file. To find yours, sign in and open `/manage`, which shows your account ID. Separate multiple IDs with commas.
4. Run `npm --prefix backend start` and `npm run dev` in separate terminals. Open the URL printed by Vite. The development proxy forwards `/api` to port 5000 by default.
5. Sign in as an administrator and open **Manage**. Add an educator, publish a lecture using an embeddable YouTube URL, and download that lecture's codes. Each lecture starts with 50 codes of 16 digits. A code belongs to the first student who uses it, and that student can rewatch the lecture without entering it again. Give each student a different code. Use **Add codes** when a lecture needs more, then download again: the file lists unused and used codes separately.

The optional Clerk webhook at `POST /clerk` synchronizes signed user creation, update, and deletion events to MongoDB. Set `CLERK_WEBHOOK_SECRET` to enable verification. Sign-in and lecture access use Clerk session tokens directly.

## Verify

Run `npm run lint`, `npm run build` and `npm --prefix backend test`. The tests need a local MongoDB server. They create a temporary database, delete it afterwards, and never use `MONGODB_URI`. Set `TEST_MONGODB_SERVER` to use a server other than `mongodb://127.0.0.1:27017`.

## Deploy

The `Dockerfile` builds one service that hosts both the website and the API, so any host that runs Docker images works.

1. Create a production instance in Clerk and use its live keys.
2. Set the build argument `VITE_CLERK_PUBLISHABLE_KEY`.
3. Set these on the host: `MONGODB_URI`, `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `DROOSAK_ADMIN_IDS`, and `FRONTEND_ORIGIN` with the full site address, such as `https://example.com`. The service listens on `PORT`, or 5000 if it is not set.
4. Use `/api/health` as the health check.

Clerk user IDs differ between development and production, so update `DROOSAK_ADMIN_IDS` when you switch.

To host the two parts separately, serve `dist` with an SPA fallback to `index.html`, set `VITE_API_URL` to the API's HTTPS origin before building, and set `FRONTEND_ORIGIN` on the API to the website's origin.

The code gates playback within Droosak. Anyone with the underlying YouTube URL may still share or open it according to the video's YouTube visibility settings.

## Local screenshot demo

Run `npm run dev -- --mode demo` to open a sample catalog with four fictional educators and twelve lecture descriptions. It uses the configured Clerk sign-in and runs without MongoDB. The sample catalog is for browsing and screenshots.
