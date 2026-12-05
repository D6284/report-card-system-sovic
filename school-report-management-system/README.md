# School Report Management System

Status: school administration, teacher mark entry and review, results, and report-card generation are implemented.

## Setup (first run)
1. Configure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local` and Vercel (the equivalent `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` aliases are also accepted). If both public variables are absent, the deployment's existing public Supabase project settings are used as a fallback. These values are public by design and remain subject to row-level security. Set `SUPABASE_SERVICE_ROLE_KEY` only as a private server-side variable for privileged operations. Never put it in a `NEXT_PUBLIC_*` variable.
2. Auth settings: disable public sign-ups (Authentication, Providers, Email, turn off "Allow new users to sign up").
3. Inspect the existing migration history and schema before changing the database. Apply only unapplied migrations in numeric order (`001` through `010`); do not manually rerun migration files against a populated project.
4. Install: `npm install` (config files tsconfig, next, tailwind and postcss are included).
5. Create the first school and administrator (SQL editor, replace placeholders):
   - Authentication, Users, "Add user" with email and password.
   - `insert into schools (name) values ('Your School') returning id;`
   - `insert into profiles (id, full_name) values ('<auth user id>', 'Admin Name');`
   - `insert into school_memberships (school_id, user_id, role) values ('<school id>', '<auth user id>', 'school_admin');`
   - `insert into school_settings (school_id) values ('<school id>');`
6. Run checks: `npm run typecheck && npm test`. Then `npm run dev` and sign in at /login.

## Assessment and report-card setup
- Run migration `006_assessment_weights.sql` before using the assessment configuration or generating reports with configurable weights.
- In **Admin → Academic years**, add the actual assessment components used in each term, then set their labels and relative weights. No separate exam is assumed. A report-card term can contain up to four components to preserve readable assessment columns on one A4 page.
- Configure annual term weights there as well. A third-term report includes the first-, second-, and third-term comparison plus the weighted annual average and position. Earlier term cards omit results from future terms.
- Report generation requires approved marks for official cards. Provisional previews may show submitted marks but do not save official results.

## Production authentication and privileged operations
- Production sign-in always uses Supabase Auth email/password. `LOCAL_AUTH_ENABLED` is ignored in production and only supports local development.
- Student and school-scoped CRUD uses the authenticated user's Supabase session and RLS. Teacher account provisioning, result calculation, official report archive writes, and super-admin operations require `SUPABASE_SERVICE_ROLE_KEY`; keep it private in Vercel and ensure it belongs to the same project.
- After setting or changing environment variables in Vercel, redeploy so the serverless functions receive the new values.

## Notes
- Files import with `.ts` extensions (allowed by the included tsconfig). Tests run with plain Node 22: `npm test` (no install needed for engine, results and report tests).
- Local PDF generation: Chrome or Edge is detected automatically on Windows; otherwise set `CHROME_PATH` in `.env.local` to the browser executable. On Vercel `@sparticuz/chromium` is used, and the route ensures its Amazon Linux 2023 libraries and bundled Open Sans fonts are extracted and discoverable.
- Pages use plain Tailwind elements; shadcn/ui components can replace them later.

## Run order
After verifying migration history, apply only missing migrations through `010_principal_role.sql`, then create academic years, classes, subjects (assign with coefficients and groups), students, teachers, and assignments. To connect a different Supabase project, set the URL and publishable key together in the environment.

## Deploy
Push to GitHub, import in Vercel, configure the two public project variables and the private service-role key, then deploy.
PDF generation uses `puppeteer-core` with `@sparticuz/chromium` in a Node serverless route (set a generous `maxDuration`).
