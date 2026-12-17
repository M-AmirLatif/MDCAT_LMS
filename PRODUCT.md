# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary audience:** Pakistani Pre-Medical, PMDC MDCAT 2026, and NUMS aspirants studying daily on mobile and desktop (evening/night study and daytime revision) across Punjab (UHS), KPK (KMU), Sindh (DUHS/JSMU/LUMHS), Federal/AJK/GB (SZABMU), and Balochistan (BUMHS).
- **Secondary users:** Subject teachers and admins managing MCQ banks, CSV imports, past papers, live classes, and blog guides.

## Product Purpose

Deliver a fast, distraction-free, free-to-start MDCAT & NUMS preparation platform combining chapter-wise MCQ practice, 200-MCQ timed Full Length Papers (FLPs), solved provincial past papers, scientific formula rendering (KaTeX), and merit/aggregate tools.

## Positioning

Combines free chapter-wise MCQs with step-by-step explanations, accurate KaTeX physics/chemistry notation, provincial past papers (UHS, KMU, DUHS, SZABMU, BUMHS, NUMS), and an aggregate/merit toolkit in one lightweight web app built specifically for Pakistan's medical entrance system.

## Operating Context

- Students frequently practice on mobile 3G/4G networks, use browser Back to review previous questions, and switch between dark mode (night study) and light mode (daytime reading).
- Must keep zero accidental test resets on page refresh and crisp math/chemistry formula readability.

## Capabilities and Constraints

- Existing React + Vite SPA (`frontend/`) + Express/MongoDB API (`backend/`), live on `www.acemdcat.com` and `api.acemdcat.com`.
- Preserve all existing public, SEO, provincial, blog, calculator, and quiz routes (`/mcqs/:subject/:chapterId/attempt`, `/aggregate-calculator`, `/mdcat-2026-syllabus`, `/mdcat-merit-lists`, etc.).
- Preserve dark/light theme support, KaTeX math/chemistry rendering, and quiz state/history persistence.

## Brand Commitments

- Keep the **AceMDCAT** brand name, logo mark, and core student/teacher workflows intact.
- Replace the generic blue/purple AI-generated aesthetic across the site with an intentional, domain-authentic visual identity.

## Evidence on Hand

- Live MCQ banks across Biology, Chemistry, Physics, English, Logical Reasoning, FLPs, and Past Papers (`backend/src/controllers/mcqController.js`, `frontend/src/pages/McqModule.jsx`).
- Public SEO tools & landing pages (`AggregateCalculator.jsx`, `MdcatSyllabus2026.jsx`, `MdcatMeritLists.jsx`, `RegionalMdcatPage.jsx`, `BlogList.jsx`).
- Public hero/OMR/auth WebP illustrations in `frontend/public/`.

## Product Principles

1. Clarity and academic trust over decorative tech clichés.
2. Fast, legible mobile-first practice on constrained Pakistani mobile networks.
3. Zero-friction entry into real MCQs and calculators before asking for sign-up.
4. Respect student focus during timed tests and formula reading.

## Accessibility & Inclusion

- Dark and light themes with ≥4.5:1 body text contrast, keyboard-accessible quiz controls, and legible KaTeX equations at small mobile viewports.
