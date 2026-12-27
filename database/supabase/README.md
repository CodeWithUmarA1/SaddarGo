# SaddarGo cloud pilot
The XAMPP backend and local database remain separate and unchanged. The online Supabase project is SaddarGo, in its own free organization.
Project URL: https://grlyxzzphebmsuraspvk.supabase.co
1. The first schema applies only to a new independent SaddarGo Supabase project. Tables in the private schema are not exposed directly. Authenticated RPCs enforce immutable roles, order ownership, assigned partner, private PINs, chat and payment confirmation.
2. The second migration is a pilot-only signup guard. It permits fictional unique @example.test addresses and all-zero phone numbers. For this pilot alone, Supabase email confirmation and magic links are off and password minimum is 12. Do not collect real personal details or make real deliveries.
3. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in the ignored .env.cloud.local (the public browser key is available in Supabase dashboard). Never put a service-role key, database password or user tokens in GitHub.
4. npm run build -- --base=./ --mode cloud builds the online HTTPS version. The standard build without cloud env continues to use the XAMPP API.
5. Tests/test-cloud.mjs validates auth, roles, masked PIN and the shopping flow against the pilot with fictional QA users. Tests/test-cloud-ui.mjs checks the cloud-configured build in a mobile-size browser. They create fictional data only.
6. Before production: enable email confirmation and custom SMTP, remove pilot-only gate through a reviewed migration, implement account recovery/deletion, partner identity and location consent, support/privacy policies, abuse safeguards and test security. Do not migrate existing MySQL data by default.
