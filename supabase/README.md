# Supabase setup

1. Create a Supabase project.
2. Run `supabase/schema.sql` in the project's SQL Editor.
3. In `index.html`, replace `YOUR_SUPABASE_URL` and `YOUR_SUPABASE_PUBLISHABLE_KEY` with the project URL and publishable (or legacy anon) key from Project Settings → API. Never put a secret/service_role key in the page.
4. In Authentication → URL Configuration, add the deployed GitHub Pages URL to Site URL and Redirect URLs.
5. Open the app and use “Sign in / create account”. Existing browser data remains local; after sign-in, that account's cloud data loads and subsequent changes sync automatically.

The database stores one JSONB state row per authenticated user. Row Level Security restricts reads and writes to its owner. Keep using Backup / Restore for manual exports.
