# K{devs} — KIIT Registration Portal

Official KIIT Koding Club portal built with Next.js (App Router), Tailwind CSS, Firebase (Firestore & Auth), Cloudinary, and Nodemailer/SMTP.

## Features

- **Beautiful Responsive Landing Page:** Complete recreation of the Space Grotesk theme, code window, metrics, and location details.
- **Dynamic Registration & Passcode Generation:** Restricts registrations strictly to `@kiit.ac.in` emails. Generates a unique QR ticket and 4-digit passcode for attendance.
- **Email Delivery:** Automatically delivers QR tickets and passcodes to verified KIIT email IDs.
- **Join Live Sessions:** After registration closes or when the session goes live, students can enter their credentials or scan their ticket to directly redirect to the private Google Meet/live session.
- **Admin Dashboard:** Includes Firebase Auth secure access to create/update events, add meeting links, view student registrations, toggle check-in status, and delete entries.

## Tech Stack
- **Framework:** Next.js (App Router)
- **Styling:** Tailwind CSS & Custom CSS
- **Database/Auth:** Firebase Firestore & Client/Admin SDK Auth
- **Asset Upload:** Cloudinary API
- **SMTP Mailer:** Nodemailer (configured with Google App Passwords)

## Setup & Run
1. Create a `.env.local` file based on `.env` template.
2. Run development server:
   ```bash
   npm run dev
   
   ```
```bash 
git add .
git commit -m "Fix: Fix all the issue"
git push -u origin main

```
