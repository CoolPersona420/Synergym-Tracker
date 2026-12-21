# Working on Synergym

- **Secrets:** never print or commit the Supabase secret or service keys or a Vercel token. Only the Supabase URL and
  publishable key ship in the app.
- **Show before building:** suggest the work, with examples or mockups, before implementing. Show a mockup
  (screenshots or a recording of the real build) before every deploy.
- **Release flow:** the website is in beta, so releases go straight to live, with no stop on Dev for the owner to
  test. Work is committed on the `dev` branch, and `dev` stays level with `main`.
  1. `npx eslint .`, `npm test`, then the full browser suite:
     `PW_CHROMIUM=/opt/pw-browsers/chromium npx playwright test --reporter=line --trace off` (about 33 minutes).
  2. Show the owner screenshots or a recording of the real build (see "Show before building").
  3. Ship only once the suite has passed: push `dev`, fast-forward `main` to it (`git push origin dev:main`), then
     check that `/version.json` on the live site shows the new version.
  4. Android is paused: the owner switched `.github/workflows/android.yml` off. Don't run, check or re-enable it
     until they say so. When it's back on, the push to `main` runs it: it builds both APKs, opens them on an emulator
     and publishes release `v<version>` with them; check that the run passed and the release has both APKs. The
     signing key lives only in the repo's Actions secrets (and the owner's backup); never commit it.
- **One cohesive unit:** the app, its data and the website (README and GitHub page) always move together. When a
  feature adds or changes stored data, the same release updates everything it touches: Export (JSON and CSV in
  `exportData`, `src/lib/exporter.js`), Import (`src/lib/importer.js`, `import_replace` in `supabase/schema.sql`), the
  cleaning in `src/lib/sanitize.js`, offline storage and sync (`localdb.js`, `sync.js`), the schema, the README (data
  model, feature text, screenshots), the user guide, and the tests (`tests/unit/export.test.js` round-trips a full
  backup). Nothing ships with one of them behind.
- **Each release updates:** RELEASE_NOTES.md (newest first; its first three bold bullets feed the in-app update
  popup), the version line in README.md, the guide in `src/ui/guide.js`, and the version in `package.json` and
  `package-lock.json`.
