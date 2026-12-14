# Job Board (MERN) – CODSOFT Level 2 Task 1

Employers post jobs; candidates search, view details, upload a resume and apply.
Stack: React (Vite) · Node.js + Express · MongoDB (Mongoose).

## Run in VS Code (quickest way)
1. Install **Node.js 18+** and **MongoDB Community Server** (https://www.mongodb.com/try/download/community). Keep MongoDB running (it starts automatically on Windows after install).
   No MongoDB? Create a free MongoDB Atlas cluster and paste its connection string as `MONGO_URI` in `server/.env`.
2. In VS Code choose **File > Open Folder** and select the unzipped `jobboard` folder.
3. Open the terminal (**Terminal > New Terminal**) and run:
```bash
npm run setup     # installs everything, only needed once
npm run dev       # starts the API (port 5000) and the website (port 5173)
```
4. Open http://localhost:5173. Demo jobs and demo accounts are added automatically on the first start.

Demo logins (password `Demo@1234`): employer@demo.com and candidate@demo.com

`server/.env` is already filled in for local use. Change `JWT_SECRET` before you deploy.
To reset the demo data at any time: `npm run seed`.

## Task checklist
| Requirement | Where |
|---|---|
| Home page, welcome + featured jobs | `client/src/pages/Home.jsx` |
| Job listings page | `pages/Jobs.jsx` (filter by type, pagination) |
| Job detail page | `pages/JobDetail.jsx` |
| Employer dashboard (account, post/edit/delete jobs, review applicants) | `pages/EmployerDashboard.jsx` |
| Candidate dashboard (profile, application status) | `pages/CandidateDashboard.jsx` |
| Application form with resume upload | `JobDetail.jsx` + `POST /api/jobs/:id/apply` |
| Search | `components/SearchBar.jsx` + `GET /api/jobs?q=&location=&type=` |
| Email notifications | `server/src/mailer.js` (welcome, application received, new applicant, status change) |
| Authentication and security | bcrypt (12 rounds), JWT, role checks, helmet, rate limiting, NoSQL-injection filter, private resume files (PDF/DOC/DOCX, 2 MB) |
| Mobile responsive | `client/src/styles.css` (breakpoint at 800px, menu button) |

Emails: if `SMTP_HOST` is empty, emails are printed in the server console (good for demos).
For real emails, use any SMTP provider (Gmail app password, Brevo, Mailtrap).

## Deploy for free
1. **Database**: create a free cluster on MongoDB Atlas, allow access from anywhere, copy the connection string.
2. **API on Render**: New Web Service from your repo, root directory `server`, build `npm install`, start `npm start`.
   Environment: `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` (your Netlify URL), optional SMTP values.
   Note: Render's free disk is temporary, so uploaded resumes are lost on redeploy. Fine for a demo; for real use, move uploads to cloud storage.
3. **Website on Netlify**: root directory `client`, build `npm run build`, publish `dist`.
   Environment: `VITE_API_URL=https://YOUR-API.onrender.com/api`.
   (`public/_redirects` already handles page refreshes.)
4. Run `npm run seed` once against the Atlas URI to add demo data.

## Push to GitLab
```bash
git init && git add . && git commit -m "Job board: MERN full stack"
git remote add origin https://gitlab.com/<username>/job-board.git
git branch -M main && git push -u origin main
```
