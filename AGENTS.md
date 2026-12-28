## Project rules

- Keep editable site copy in `src/content/siteContent.ts`. Components read it from that file.
- The public booking form uses `createServerFn` in `src/lib/forms.functions.ts`. Validate with Zod, keep the honeypot and the shared per-email and global D1 limits, and write through server-side storage. Workers use D1 and local development uses SQLite.
- Every admin operation requires a verified Cloudflare Access application JWT and an explicit `admin` role in the D1 `user_roles` table.
- Apply schema changes through SQL migrations. Keep the database constraint that allows at most one confirmed booking per slot.
