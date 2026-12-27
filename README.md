# Annapoorani Mess

> A warm, story-led website for Annapoorani Mess, a Chettinad-style restaurant in Madurai.

The site brings the restaurant’s food, cooks, history, daily menu, and catering services together in a responsive single-page experience. Visitors can explore the sections and send a function or bulk-order enquiry directly to the mess by email.

---

## Features

- Responsive landing page with a rotating food-photo hero
- About, cooks, breakfast and dinner menu, history timeline, and catering sections
- Scroll-driven motion built with GSAP and ScrollTrigger, with smooth scrolling from Lenis
- Eight catering cards for weddings, family functions, festivals, housewarmings, corporate events, temple and community events, school and college events, and other occasions
- Enquiry form with server-side validation and SMTP email delivery
- Vercel deployment configuration for the website and API

---

## Repository Structure

```text
annapoorani-mess/
├── README.md
├── package.json
├── vercel.json             # Vercel build, assets, and SPA routing
├── api/                    # Vercel serverless API entry points
│   ├── enquiries.js
│   └── health.js
├── client/
│   ├── public/images/      # Hero, menu, cook, function, and year photos
│   ├── src/
│   │   ├── components/     # Shared React components
│   │   ├── hooks/          # GSAP, ScrollTrigger, and Lenis setup
│   │   ├── sections/       # Hero section
│   │   ├── App.jsx         # Page sections and enquiry form
│   │   ├── main.jsx        # React entry point
│   │   └── styles.css      # Site styles and responsive layouts
│   └── vite.config.js
└── server/
    └── src/server.js       # Express API and SMTP email delivery
```

---

## Prerequisites

- **Node.js:** 20.19+ or 22.12+
- **npm**
- An SMTP account for delivering enquiry emails

---

## Getting Started

### 1. Install dependencies

From the repository root:

```bash
npm install
```

### 2. Configure email

Copy `.env.example` to `.env` and enter the SMTP details for your email provider:

```env
PORT=5000
CLIENT_URL=http://localhost:5173
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your-smtp-username
SMTP_PASS=your-smtp-password
MAIL_FROM=website@your-domain.com
MAIL_TO=restaurant-inbox@example.com
```

For Gmail, use an app password. Keep `.env` private; it is excluded from Git. For Vercel, add the SMTP values in the project’s Environment Variables settings instead of uploading an `.env` file.

### 3. Start the development servers

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Vite serves the React app and proxies `/api` requests to the Express server on port `5000`.

---

## Enquiry API

The form sends a `POST` request to `/api/enquiries`. The Express API validates the submitted name, phone number, and details, then uses Nodemailer and the configured SMTP account to email the enquiry to `MAIL_TO`. Submissions are emailed directly; the project does not use a database to store them.

The health endpoint is available at `GET /api/health`.

Required email environment variables: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, and `MAIL_TO`.

---

## Build and Run in Production

Create the optimized client build:

```bash
npm run build
```

To run the built site and API together with Express, configure the production environment variables and start the server:

```bash
npm start
```

For Vercel, `vercel.json` builds the client into `dist/client` and routes API requests through the serverless entry points in `api/`. Configure the SMTP environment variables in Vercel before testing form submissions.

---

## Replacing Images

Replace image files while keeping their current names and formats so the existing references continue to work:

| Images | Location |
| --- | --- |
| Hero carousel (`hero-slide-01` to `hero-slide-08`) | `client/public/images/` |
| Owner portrait | `client/public/images/mess-owner.png` |
| Cook portraits | `client/public/images/cook-01.jpg` and `cook-02.jpg` |
| Breakfast and dinner menu photos | `client/public/images/menu/breakfast.png` and `dinner.png` |
| Catering cards | `client/public/images/functions/` |
| Year timeline (`year-2007.jpg` to `year-2025.jpg`) | `client/public/images/years/` |

Use landscape images for the hero and catering cards, and portrait images for the cook photos. The year timeline currently has one image for each year from 2007 through 2025.
