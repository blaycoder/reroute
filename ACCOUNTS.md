# Student accounts

ReRoute uses Supabase only for authentication. Keep DATABASE_URL pointed at the existing Prisma PostgreSQL database. No schema migration or student data import is needed.

1. Enable email with confirmation and Google in Supabase Auth. Configure the Google credentials there. Set a minimum password length of 12 and configure production email delivery.
2. Allow the exact /account and /account?reset=1 return URLs for localhost and each trusted deployment. Use a separate test auth project for previews.
3. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local and deployment settings before building. Use only the publishable key. Keep the project URL stable because it namespaces account IDs.
4. Visit /account. Test registration, confirmation and password recovery in the same browser. Check Google login, sign-out, and resuming a partially answered diagnostic in a second browser. Verify a different account cannot access the original session.

Student IDs are derived from the provider URL and verified user ID. Guest access uses an HTTP-only session cookie. Starting another guest profile replaces that cookie. Older anonymous records have no proof of ownership and cannot be claimed by ID. Guests should sign in before starting for cross-device progress. Resume restores the latest diagnostic or its topic report, not an exact lesson screen.
