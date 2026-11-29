# Render deployment

The first hosted version is an explicitly labelled demo on a single free Node web service. It serves the exported Expo web client and API together. Set EXPO_PUBLIC_API_URL=/api during build so requests use the same HTTPS origin. Android development still uses a full API URL.

Build command: `npm ci --include=dev && npm run build:web`

Start command: `node apps/api/src/host.js`

Environment: NODE_VERSION=22.16.0, NODE_ENV=production, DATA_MODE=demo, ALLOW_DEMO_DEPLOYMENT=true, EXPO_PUBLIC_API_URL=/api.

The demo uses sample providers and isolated visitor sessions with signed HttpOnly cookies. Do not enter personal information. Bookings reset when the service restarts. Free hosting can sleep when inactive. Real accounts and durable bookings require a dedicated Supabase project and DATA_MODE=supabase. Remove ALLOW_DEMO_DEPLOYMENT when enabling the live service.

Render service settings are the deployment source of truth. Health endpoint: /api/health. The same Node process handles browser history fallbacks and API traffic.
