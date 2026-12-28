# NetLeap IT Training & Solutions — Website Redesign

Frontend website and admin portal for **NetLeap IT Training & Solutions** (Nashik). Built with plain HTML, CSS, and JavaScript, connected to the Spring Boot + PostgreSQL REST API for live content and form submissions.

## Live Links

- **Website:** https://redesignnetleap.netlify.app
- **Admin Portal:** https://redesignnetleap.netlify.app/admin
- **Backend API:** https://netleap-api.onrender.com
- **Backend Repo:** https://github.com/heyyrayo/netleap-api

> **Note:** The backend runs on Render's free tier, so the first request after an idle period can take 30–60 seconds to wake up.

## Pages & Structure

```text
Redesign/
├── index.html          # Home page (hero, branches, hiring partners, popular courses, reviews)
├── courses.html        # Full course catalog (NCIIP+ / NCIIA+) with filter, search & inquiry form
├── placements.html     # Placed students, hiring companies & student reviews
├── about.html          # About NetLeap, founder & team members
├── career.html         # Internship domains & application form
├── internship.html     # Redirects to career.html
├── events.html         # Events and workshops
├── gallery.html        # Photo gallery with category filtering
├── contact.html        # Branches, contact details & inquiry form
├── admin.html          # Admin portal for managing site content & submissions
├── style.css           # Public website styles (light & dark theme, responsive scaling)
├── admin.css           # Admin portal styles
├── script.js           # Public site logic & API integration
├── admin.js            # Admin portal logic & JWT-authenticated API calls
├── logo2.jpg           # NetLeap brand logo
├── images/             # Site photos, course thumbnails, company logos & placement images
└── database-design.md  # 12-table PostgreSQL schema documentation
```

## Features

- Responsive layout across desktop and mobile, with light/dark theme toggle
- Live data loaded from the backend API (branches, courses, internship domains, hiring companies, placements, approved reviews, events, gallery, and team)
- Working forms for course inquiries, internship applications, and student review submissions (saved to PostgreSQL; reviews appear publicly after admin approval)
- Admin portal (`/admin`) to add, edit, or remove branches, courses, events, gallery items, team members, hiring partners, placements, and to review inquiries, internship applications, and pending testimonials
- Clean URL compatible (works with both local `.html` links and Netlify's Pretty URLs)

## Running Locally

Because there is no build step, you can open it with any static server (for example, VS Code **Live Server**):

1. Open the `Redesign` folder in VS Code.
2. Start **Live Server** (usually `http://127.0.0.1:5500`).
3. When served from `localhost` or `127.0.0.1`, `script.js` and `admin.js` automatically point to `http://localhost:8080`.

To run the backend locally as well, start the `netleap-api` Spring Boot project on port `8080`.

### Custom API URL

Both `script.js` and `admin.js` default to:

- `http://localhost:8080` on local hosts (`localhost` / `127.0.0.1`)
- `https://netleap-api.onrender.com` everywhere else

You can override this on a page by setting `window.NETLEAP_API_BASE` before the script loads.

## Deployment

- Hosted on **Netlify** from the `main` branch of `https://github.com/heyyrayo/RedesignNetleap`.
- No build command is required (publish directory: `/`).
- Every push to `main` automatically deploys the updated site.

## Hosting & Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript, Font Awesome
- **Backend:** Java 25, Spring Boot 4, Spring Security (JWT), Caffeine Cache ([netleap-api](https://github.com/heyyrayo/netleap-api))
- **Database:** PostgreSQL (Neon)
- **Hosting:** Netlify (frontend), Render (API)

## Team For Netleap

- **Task:** Redesign the Netleap Website
- **Team Leader:** Amit Rahul Manwar

### Team Members

1. Rutuja Balasaheb Gayake – FrontEnd Developer
2. Shaurya Sandeep Kulkarni – BackEnd Developer
3. Sahil Sayyad – BackEnd Developer
4. Amit Rahul Manwar – Database Administrator / Designer
