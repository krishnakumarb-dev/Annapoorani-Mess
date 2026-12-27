# Annapoorani Mess

Restaurant landing page using React, Vite, GSAP/ScrollTrigger, Lenis, and an Express API. The enquiry API sends email through SMTP. It does not use MongoDB or store submissions.

## Project structure

```text
client/
  public/images/       JPG hero, owner, and individual cook placeholders
  src/
    sections/Hero.jsx  Five-second image carousel
    hooks/             GSAP, ScrollTrigger, and Lenis lifecycle
    App.jsx            Page sections and enquiry form
    main.jsx           React entry point
    styles.css         Responsive styles
  vite.config.js       Vite dev server and API proxy
server/
  src/server.js        Express API and SMTP mail delivery
package.json           Workspace scripts and dependencies
.env.example           SMTP configuration template
```

## Run locally

Use Node.js 20.19+ or 22.12+.

1. In the project folder, install packages:

   ```powershell
   npm install
   ```

2. Copy `.env.example` to `.env` and fill in SMTP credentials and the destination address.
3. Start the frontend and API together:

   ```powershell
   npm run dev
   ```

4. Open [http://localhost:5173](http://localhost:5173).

Vite proxies `/api` requests to the Express server on port 5000. Use the SMTP host, username, and password supplied by your email provider. For Gmail, use an app password rather than your normal account password. Keep `.env` private; it is ignored by Git.

## Enquiries

The form posts to `POST /api/enquiries`. The server validates the fields and sends the message to `MAIL_TO` using Nodemailer. Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, and `MAIL_TO` in `.env`. No database is needed.

## Build

```powershell
npm run build
```

Set `NODE_ENV=production` and the same mail settings before running `npm start`; Express then serves the built client and enquiry API from one process.

Replace the two cook portraits separately in `client/public/images/cook-01.jpg` and `client/public/images/cook-02.jpg`. Keep the same filenames so the page picks up the photos without code changes.

The eight hero image placeholders are JPG files in `client/public/images/`, named `hero-slide-01.jpg` through `hero-slide-08.jpg`. Replace them with landscape restaurant photos using the same filenames. The carousel advances every seven seconds; previous and next arrows sit at the bottom right of the image area.

Each catering card has an image placeholder in `client/public/images/functions/`: `weddings.jpg`, `family-functions.jpg`, `festivals.jpg`, `house-warming.jpg`, and `any-occasion.jpg`. Replace each file with its matching event photo using the same filename.
