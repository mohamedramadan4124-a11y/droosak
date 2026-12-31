# Droosak

A learning platform where anyone can browse lectures, and students unlock each video with a single-use access code.

**Built with:** React, Node.js, Express, MongoDB, Clerk, Tailwind CSS and Docker

![Droosak home page with a list of educators](docs/home.png)

## Features

- Public catalog of educators and their lectures
- Sign-in with Clerk
- 16-digit access codes, each usable by one student
- Students can rewatch an unlocked lecture without entering the code again
- Admin page to manage educators and lectures and to download codes

![Lectures by one educator](docs/lectures.png)

*Screenshots use a demo catalog with fictional educators.*

## How it works

- **One code, one student.** Unlocking is a single atomic MongoDB update, so two students cannot claim the same code at the same time.
- **Private fields stay private.** The public catalog does not return video links or codes.
- **Server-side permissions.** The server checks who is an administrator on every admin request.

## Code

The code is private. This page shows what the project does, and I can walk through the code in an interview.
