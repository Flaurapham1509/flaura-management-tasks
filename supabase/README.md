# Supabase setup

1. Create a Supabase project.
2. Run `supabase/schema.sql` in the project's SQL Editor.
3. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` with the project URL and publishable (or legacy anon) key from Project Settings → API. Never put a secret/service_role key in client env vars.
4. In Authentication → URL Configuration, add the deployed GitHub Pages URL to Site URL and Redirect URLs.
5. Open the app and sign in or create an account. Sign-in is required; all data is stored in the cloud.
6. To keep logins from expiring, leave “Time-box user sessions” and “Inactivity timeout” off in Authentication → Sessions (both are off by default).

The database stores one JSONB state row per authenticated user. Row Level Security restricts reads and writes to its owner. Keep using Backup / Restore for manual exports.
