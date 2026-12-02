# BUILD 03 — Public Website

**Project:** SPMB SMP IT Bustanul Ulum 2027/2028  
**Status:** SOURCE IMPLEMENTED — VALIDATION PENDING

## Delivered routes

- `/` — public landing page
- `/profil` — school profile and RAMAH values
- `/persyaratan` — preliminary document preparation guidance and free registration notice
- `/jadwal` — registration wave and schedule information placeholder
- `/pengumuman` — announcement center empty state
- Shared public header/footer and responsive navigation

## Content integrity

- Registration fee is shown as free (Rp0), according to PRD 1.1.
- Number of waves remains configurable; no fixed wave count is hardcoded.
- Exact registration dates and total quota remain unpublished because the school has not confirmed them.
- Document list is explicitly marked preliminary and subject to official school confirmation.
- The page does not invent accreditation, school facilities, achievements, official vision/mission, or contact details.

## Design system

- Emerald/forest green, warm white, and muted gold.
- Responsive navigation with mobile horizontal links.
- Reusable public shell, page intro, and footer.
- Semantic headings and descriptive page metadata.

## Validation status

- Source files created: PASS
- Route files present: PASS
- package.json parse: PASS
- TypeScript: NOT RUN
- ESLint: NOT RUN
- Next.js production build: NOT RUN
- Browser/mobile visual QA: NOT RUN
- Link/navigation E2E: NOT RUN

Do not publish until build and functional checks pass and the school confirms official content.
