# AWS Student Builder Group — Ramdeobaba University, Nagpur

Interactive 3D web platform, member portal, and protected CMS for the **AWS Student Builder Group** at **Ramdeobaba University, Nagpur**.

## Tech Stack
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Three.js (3D Cloud Universe + floating digital islands + orbiting AWS-inspired service objects + interactive raycasting), GSAP (`ScrollTrigger` + hero choreography)
- **Backend**: Express + TypeScript API with `scrypt` salted hashing, HMAC-SHA256 signed `HttpOnly` session cookies, RBAC (`super_admin`, `content_editor`, `moderator`), rate limiting, and `multer` media uploads
- **AWS Production Ready**: Adapters for **Amazon Cognito** (`aws-jwt-verify`), **Amazon DynamoDB** (`@aws-sdk/lib-dynamodb`), **Amazon S3** (`@aws-sdk/client-s3`), **Amazon CloudFront**, and **AWS Amplify** (`infra/template.yaml` + `amplify.yml`)

## Local Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Create a pre-authorized Admin Account** *(zero hardcoded passwords exist in source code)*
   ```bash
   npm run admin:setup
   ```
   This prompts for email, name, role (`super_admin`, `content_editor`, or `moderator`), and password (stored salted with `scrypt` inside gitignored `server/data/admins.json`) and generates `.env` with a random `SESSION_SECRET` if absent.

3. **Run in Development** (API on `127.0.0.1:4173`, Vite client on `localhost:5173`)
   ```bash
   npm run dev
   ```

4. **Production Build & Run**
   ```bash
   npm run build
   npm run build:server
   npm start
   ```

## Pages & Features
- `/` — Interactive 3D Cloud Universe (`CloudUniverseCanvas`), GSAP scroll transitions, stats, upcoming events, pinned announcements, collaborator CTA
- `/about` — Community mission, vision, and objectives
- `/events` — Filterable upcoming & past events, search, details modal, registration links
- `/announcements` — Categorized & pinned updates
- `/speakers` — Speaker profiles, expertise tags, session details, socials
- `/team` — Separate Faculty Mentors, Core Members, and Community Builders sections
- `/collaborators` — Collaborator showcase + live Partner/Sponsor/Mentor Inquiry Form
- `/contact` — Contact form + Ramdeobaba University, Katol Road, Nagpur location
- `/admin` — Protected CMS supporting full CRUD across Homepage, About, Events, Announcements, Speakers, Faculty/Members/Community, Collaborators, Inquiries, Contact Inbox, and Media Uploads
