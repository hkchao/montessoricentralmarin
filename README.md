# Montessori School of Central Marin — website

Modern rebuild of [montessoricentralmarin.org](http://www.montessoricentralmarin.org) as a Next.js 16 (App Router) + Tailwind CSS v4 site. All pages are statically prerendered.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm run start
```

## Where things live

| Path | What |
| --- | --- |
| `src/lib/site.ts` | **All site content in one place**: contact info, hours, nav, programs, day schedules, curriculum, enrichment, admissions steps, PDF links. Edit copy here. |
| `src/app/` | Routes: `/`, `/about`, `/programs`, `/admissions`, `/contact`, plus `sitemap.xml`, `robots.txt`, favicon (`icon.jpg`). |
| `src/components/PageHero.tsx` | Shared banner frame: content-hugging height, left-justified type with a matching gradient, focal-point `object-position`, media plane capped at 1600px with navy fill beyond. |
| `src/components/` | Header (sticky, mobile menu), footer, sticky mobile call/map/tour bar, tour request form. |
| `src/app/globals.css` | Brand tokens (navy, sun gold, sage, cream), fonts (Fraunces + Figtree), two motions (hero rise-in, scroll reveal). |
| `public/brand/` | Original school logo, AMS logo, Pacific Sun Best of Marin 2026 badge. |
| `public/images/` | Photos. `hero-children-original.jpg` is the original 775px hero; `hero-children-wide.png` is the AI-extended version used on the home page. `hero-*.png` interior banners are AI-generated Montessori environment images (no people). Classroom gallery JPGs are AI-restored from the school's original photos. |
| `public/docs/` | Calendar, application, enrollment, re-enrollment, and tuition PDFs from the old site. |

## Tour request form

`src/app/contact/actions.ts` is a server action that emails tour requests via [Resend](https://resend.com) (no SDK — plain `fetch`). The destination (`MSCMOfficeAssistant@gmail.com`) and sender (`MSCM Website <tours@montessoricentralmarin.org>`) are set in `src/lib/tour-mail.ts`; the sender's domain must stay verified in Resend. The API key comes from the `RESEND_API_KEY` environment variable on Vercel. Without it, the form shows a friendly "please call or email" message instead of pretending to send.

## Admin publish and git

Publishing in admin updates the live site from Vercel Blob immediately. When `GITHUB_SYNC_TOKEN` is set, each publish also commits a copy to GitHub: `src/content/published.json` (every admin override, with uploads pointed at their git copies) and the uploaded PDFs and images under `public/uploads/`. `vercel.json` skips the Vercel build for commits that only touch those paths, since live sites read them from Blob. If the commit fails, the publish still goes live and admin shows a warning.

A local dev server also reads `src/content/published.json` and shows whichever is newer by `publishedAt`: that file or the newest publish in its Blob store. So after a `git pull`, localhost shows what another deployment published (for example the fork serving the `.org` domain). Live sites never render from that file.

Run `git pull` before editing locally so admin commits don't conflict with your work.

## PDFs in admin

PDFs appear in three areas, listed with their built-in PDFs in `src/content/doc-areas.ts`: the Admissions "Application forms" list (`admissions.downloads`), the Admissions tuition button (`admissions.tuition`), and the Home calendar button (`home.calendar`). In admin, each area ends with an Add PDF button, and each PDF has Remove and, once the area holds more than one, up and down arrows.

- **Added PDFs** are stored in `docs` under `<area>.added.<time added>` and show after the built-in ones, oldest first.
- **Removed PDFs** get the area in their `hiddenIn` list, so a PDF shown in two areas (tuition, calendar) can leave one and stay in the other. Publishing drops a removed added PDF along with its uploaded file. A built-in one keeps its entry, or the default would show again.
- **Order** is saved per area in `text` under `docOrder.<area>`, as the PDF keys separated by commas. PDFs it does not mention, such as ones added later, follow it.

## Updating content

- **New school year PDFs**: drop files in `public/docs/` and update `docs` in `src/lib/site.ts`.
- **Photos**: replace files in `public/images/` (keep names). Curriculum still uses the ~300px images from the old site.

## Deploying

Standard Next.js — deploys to Vercel with zero config. Point the `montessoricentralmarin.org` domain at the project when ready.
