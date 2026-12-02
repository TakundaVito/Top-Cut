# Supabase setup in a separate organization

Top Cut can use a dedicated Supabase organization without moving its Render service or GitHub repository. No organization or project ID is embedded in the application. The project URL and publishable key select the database and Auth tenant.

## Organization and project

Choose or create the new organization in Supabase Dashboard and grant the connected account access. Confirm its exact name before project creation. Create a dedicated Top Cut project, ideally in Frankfurt to match the Render service. Review any quoted costs before accepting. Do not reuse the existing school or distribution databases.

## Database bootstrap

Apply supabase/migrations/202611250001_initial.sql to a fresh project after inspecting its tables and extensions. It requires PostGIS and btree_gist. It creates provider and service tables, schedules, bookings, geographic discovery RPCs, restricted grants and row access policies. Use supabase/provider-example.sql only after replacing its owner UUID with an actual provider Auth user. No fictional profiles are automatically inserted into the live database.

Run the staging checks listed in supabase/tests/access_and_booking.sql: separate customer identities, conflicting reservations, unavailable times, expired subscriptions and immutable booking price snapshots. A successful demo test is not verification of a live Supabase migration.

## Render environment

Set these on the existing Top Cut web service:

| Variable | Value |
| --- | --- |
| DATA_MODE | supabase |
| SUPABASE_URL | New project API URL |
| SUPABASE_PUBLISHABLE_KEY | New project publishable key |
| EXPO_PUBLIC_SUPABASE_URL | Same new project URL |
| EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Same publishable key |
| EXPO_PUBLIC_API_URL | /api |
| WEB_ORIGIN | Current verified website origin |

Remove ALLOW_DEMO_DEPLOYMENT and stale legacy keys on cutover. Rebuild and deploy because Expo public variables are embedded at build time. Never put secret or service-role keys in Expo variables, the repository or chat. The API deliberately uses the publishable key with each customer's verified access token so database policies remain effective.

## Authentication

Enable email and password sign-in with email confirmation. Configure the currently verified site URL and allowlisted redirect URLs. Use https://top-cut.onrender.com until the custom domain is verified; then configure https://topcut.vitaw.co.zw. Configure production SMTP before inviting customers and test confirmation and sign-in emails. A native Android release needs its own tested redirect/deep-link configuration.

## Cutover gates

Before switching Render out of demo mode: migration succeeds; discovery RPC returns approved subscribed providers; authenticated customer can book; another customer cannot read or cancel that booking; simultaneous overlapping requests cannot double book; health reports mode=supabase and persistence=database; account email confirmation works from the deployed domain.

The organization is currently unselected. Only Vitaw Technologies is visible to the connected account, so no project has been created and no hosted database has been changed. Demo bookings are temporary and will not be migrated as real customer records.
