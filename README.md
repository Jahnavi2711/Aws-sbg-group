# AWS Student Builder Group — Ramdeobaba University, Nagpur

Full-stack, interactive 3D web platform, student member portal, and role-based Admin CMS for the **AWS Student Builder Group** at **Ramdeobaba University (RBU), Nagpur**.

---

## Tech Stack
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, React Router, Lucide Icons
- **3D & Motion**: Three.js (`GLTFLoader`, `DRACOLoader`, `RGBELoader` HDRI, `EffectComposer`, `SSAOPass`, `UnrealBloomPass`, `OutputPass`, `InstancedMesh`, `THREE.LOD`), custom GLSL shaders, and GSAP (`ScrollTrigger`)
- **Backend**: Express + TypeScript (`server/`), `scrypt` salted password hashing, HMAC-SHA256 signed `HttpOnly` cookies, rate limiting, `helmet`, and `multer` media uploads
- **AWS Cloud Production Support**: Adapters for **Amazon Cognito** (`aws-jwt-verify`), **Amazon DynamoDB** (`@aws-sdk/lib-dynamodb`), **Amazon S3** (`@aws-sdk/client-s3`), **Amazon CloudFront**, and **AWS Amplify** (`infra/template.yaml`, `amplify.yml`)

---

## Key Features & Routes

| Route | Description |
| :--- | :--- |
| `/` | Interactive 3D **Round Global AWS Data Center Hub** (8 server mainframes, glass server halls, cryo-cooling units, DB capsules, comms spire) + **7 Floating AWS Service Clusters** (Compute, Storage, Database, AI, Networking, Security, DevOps), volumetric FBM central cloud, spacecraft, and GSAP scroll sections |
| `/about` | Community mission, vision, objectives, and Ramdeobaba University Nagpur context |
| `/events` | Upcoming & past events, search filter, event details modal, and 1-click member RSVP |
| `/announcements` | Categorized updates and pinned bulletins |
| `/speakers` | Speaker profiles, expertise tags, session details, and social links (editable placeholders) |
| `/team` | Separate **Faculty Mentors**, **Core Members**, and **Community Builders** sections |
| `/collaborators` | Featured partners + **Collaborator Inquiry Form** for sponsors, mentors & organizations |
| `/contact` | Contact form, campus address (Katol Road, Nagpur), and partner shortcut |
| `/login` | Isolated **Student Member Login & Registration** + personal RSVP dashboard |
| `/admin` | Protected **Role-Based Admin CMS** (`super_admin`, `content_editor`, `moderator`) supporting full CRUD for Homepage, About, Events, Announcements, Speakers, Faculty/Members/Community, Collaborators, Inquiries, Contact Inbox, and Media Uploads |

---

## Local Setup & Commands

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure a pre-authorized Admin Account** *(no hardcoded passwords exist in source code)*
   ```bash
   npm run admin:setup
   ```
   Follow the prompts to store a `scrypt`-hashed admin entry in `server/data/admins.json` (gitignored) and ensure `.env` contains a random `SESSION_SECRET`.

3. **Run in Development** *(Vite dev server on `http://localhost:5173`, API on `http://127.0.0.1:4173`)*
   ```bash
   npm run dev
   ```

4. **Typecheck, Build & Run Production Server**
   ```bash
   npm run lint
   npm run build
   npm run build:server
   npm start
   ```
   The compiled app serves both the SPA and API at `http://127.0.0.1:4173`.

---

## Environment Variables
Copy `.env.example` to `.env` and configure as needed:
- `AUTH_PROVIDER`: `local` (default `scrypt` + signed cookie) or `cognito` (Amazon Cognito JWT verification)
- `STORAGE_PROVIDER`: `local` (`server/data/universe.json`) or `dynamodb` (`DYNAMODB_TABLE_NAME`)
- `MEDIA_PROVIDER`: `local` (`server/uploads`) or `s3` (`S3_MEDIA_BUCKET` + `CLOUDFRONT_DOMAIN`)

---

## AWS Deployment
- Provision Cognito User Pool (with `super_admin`, `content_editor`, `moderator` groups), DynamoDB table, private S3 media bucket, and CloudFront OAC distribution using `infra/template.yaml`.
- Deploy the Vite React frontend on **AWS Amplify** using `amplify.yml`.

---

*Independent student-led campus community at Ramdeobaba University, Nagpur. Placeholder names, events, and images are pre-seeded so authorized admins can replace them directly from `/admin`.*
