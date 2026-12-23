# Digital Vanderbilt Assessment System - Rama Reddy Clinics

Digital, bilingual (English / Telugu) version of the **NICHQ Vanderbilt Assessment Scale - TEACHER Informant** (43 items), with doctor login, encrypted storage in MongoDB, searchable history and PDF reports.

**This system never produces a diagnosis.** It records responses and shows only the counts/totals printed in the form's own "For Office Use Only" box. Interpretation is left to the clinician.

## Stack
React + Vite + Tailwind | Node.js + Express 5 | MongoDB (Mongoose) | pdfkit

## Layout
```
shared/questions.json   Single source of truth: 43 original items, scales, Telugu text, office-use fields
server/                 Express API (auth, RBAC, validation, scoring, PDF, audit log)
client/                 React UI
```

## Quick start (development)
Prerequisites: Node 18+ and a running MongoDB (local or Atlas).
```bash
# 1. Backend
cd server
cp .env.example .env            # then edit - see "Secrets" below
npm install
npm run create-admin -- "Dr Name" you@clinic.example 'Str0ng#Passw0rd!'
npm run seed                    # OPTIONAL: fictional sample users + 3 fake assessments (dev only)
npm run dev                     # http://localhost:5000

# 2. Frontend (second terminal)
cd client
npm install
npm run dev                     # http://localhost:5173  (proxies /api to :5000)
```
Sample logins after `npm run seed` (password `Sample#Pass123`): `admin@example.test`, `doctor@example.test`, `staff@example.test`. **Never run the seed in production** (it refuses when NODE_ENV=production).

### Secrets
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"   # JWT_SECRET
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"   # FIELD_ENCRYPTION_KEY
```
Back up `FIELD_ENCRYPTION_KEY` separately from the database. **If it is lost, encrypted fields cannot be recovered.**

## Roles
| Role | Create assessment | View | Add clinician notes | PDF | Delete | Manage users |
|---|---|---|---|---|---|---|
| staff | yes | own entries only | no | own | no | no |
| doctor | yes | all | yes | all | no | no |
| admin | yes | all | yes | all | yes | yes |

## Tests
```bash
cd server && npm test                                   # unit tests (scoring, validation, encryption, PDF)
MONGODB_TEST_URI=mongodb://127.0.0.1:27017/rrc_test npm test   # also runs API/RBAC integration tests (DROPS that database!)
cd client && npm run build                              # production build check
```

## Security measures
- Passwords hashed with bcrypt (cost 12); strong-password policy; 5 failed logins -> 15 min lock; login rate-limit; uniform error + timing for unknown emails.
- JWT in an `httpOnly`, `SameSite=Strict`, `Secure` (production) cookie - not readable by JavaScript.
- All input validated server-side with zod (scale ranges 0-3 / 1-5 enforced, all 43 items required, no unknown fields).
- Role-based access control on every route; staff are scoped to their own records.
- Teacher details, teacher comments and clinician notes encrypted at rest with AES-256-GCM (app-level). Child name, grade, dates and responses stay plaintext so search works - **also enable MongoDB encryption at rest** (Atlas does by default; self-hosted: encrypted disk/volume).
- helmet security headers + CSP, HSTS and HTTP->HTTPS redirect in production, CORS limited to `CLIENT_ORIGIN`, request size limit, query/regex escaping, global rate-limit.
- Audit log (login, create, view, search, PDF, review, delete) in the `auditlogs` collection.
- Secrets only via environment variables; `.env` is git-ignored.

## Deployment (HTTPS)
1. Provision a Linux VM (or PaaS) and MongoDB (Atlas recommended; restrict network access to the app server, enable auth + backups).
2. Build the client: `cd client && npm ci && npm run build`. The Express server serves `client/dist` automatically, so one process serves UI + API on one origin.
3. On the server set environment variables: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `FIELD_ENCRYPTION_KEY`, `CLIENT_ORIGIN=https://your.domain`, `TRUST_PROXY=true`, `PORT=5000`.
4. Run with a process manager: `cd server && npm ci --omit=dev && pm2 start src/index.js --name rrc-vanderbilt`.
5. Terminate TLS in front (example nginx + Let's Encrypt):
```nginx
server {
  listen 443 ssl http2;
  server_name assess.example-clinic.in;
  ssl_certificate     /etc/letsencrypt/live/assess.example-clinic.in/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/assess.example-clinic.in/privkey.pem;
  location / {
    proxy_pass http://127.0.0.1:5000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $remote_addr;
  }
}
server { listen 80; server_name assess.example-clinic.in; return 301 https://$host$request_uri; }
```
   Certificate: `sudo certbot --nginx -d assess.example-clinic.in`.
6. Create the first admin with `npm run create-admin`, then add doctors/staff from the Users page. Do not seed.
7. Operational: daily encrypted MongoDB backups, keep Node/npm dependencies patched (`npm audit`), restrict server SSH, review the audit log regularly.

Patient data in India is covered by the DPDP Act 2023; have the clinic's compliance lead review consent, retention and breach-handling procedures. This README is not legal advice.

## Items needing clinic confirmation (please read)
1. **Telugu text is my translation, not clinically validated.** English is always shown alongside, and PDF reports are English-only. Have a qualified translator review `shared/questions.json` (`te` fields) before real use. Edit that file only - the UI and PDF read from it.
2. **Header directions** on photo 1 were partly cut off at the page edge; the text in `directions` was reconstructed from the visible part. Compare with the original form.
3. **Scoring** covers only the seven fields in the form's office-use box. The photographs show those labels but **not** the official instructions for how to compute them, so two are label-derived: *Total Symptom Score 1-18* = sum of item ratings 1-18, and *Average Performance Score* = mean of ratings 36-43. Please confirm against the official NICHQ scoring instructions. No cut-offs, "meets criteria" or other interpretation are implemented.
4. Section headings "Symptoms (items 19-35)" and the 5 form steps are UI groupings added by me; the form itself splits Symptoms across two pages ("Symptoms" / "Symptoms (continued)").
5. The form's "Please return this form to / mailing address / fax" box is intentionally not digitised.
6. Entry is by logged-in clinic staff/doctors on behalf of the teacher (no public teacher link), to avoid unauthenticated writes of patient data. A secure expiring teacher link is a sensible next feature.
