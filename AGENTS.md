## Project rules
- All editable site copy lives in src/content/siteContent.ts — components only read from it, so content edits stay in one file.
- Public form submissions go through createServerFn in src/lib/forms.functions.ts (zod + honeypot, admin-client insert) — anon users have no insert grants.
- The admin panel requires an explicit admin role in public.user_roles.
