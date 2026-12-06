# Production readiness

## December discovery and appointment improvements

Search distance is selectable at 5, 10, 20 or 50 km, with matching counts and reset filters. The hero action uses the actual measured search-panel position rather than a hardcoded scroll offset. Saved favourite data is validated before use. Upcoming appointments and history are separate, with an explicit refresh action, loading feedback, calendar links for active future bookings, and a rebooking shortcut. Device time updates once a minute so expired appointments do not keep showing active controls indefinitely. Provider sharing uses the platform share sheet.

Health discovery now participates in retries, allowing recovery after a sleeping API wakes. The web host has a regression test for deep links, security/cache headers and missing asset responses. Missing static assets return JSON 404 responses rather than SPA HTML.

## Delivered in this revision

- Generated editorial barbershop hero with two clients getting haircuts. The photograph is illustrative, not a claim that the pictured people are registered providers. A 1200 by 800 WebP of approximately 86 KB ships with the app. Expo Image prioritises and caches it.
- Name, shop and area search; nearest, price and rating sort; saved barbers on the device; 14 day appointment shortcut strip; cancellation confirmation.
- Request cancellation and keyed responses prevent obsolete search and availability results replacing current selections. Booking confirmation is disabled when its slot is absent from the current availability response.
- Demo sessions use independently signed HttpOnly cookies. Customers cannot read or cancel another session's appointments. Demo memory is bounded and expires old records. This is not durable account storage.
- Explicit Content Security Policy, immutable cache headers for fingerprinted assets, no-cache HTML, no-store API responses and request identifiers.
- Readable formatted source, lint, TypeScript, build and API privacy checks.

## Dark theme and request hardening update

Shared charcoal and gold theme tokens now cover forms, booking dialogs, cards, inputs and navigation. Native UI is configured dark; the SPA export receives explicit dark first-paint styles, colour-scheme metadata and keyboard focus outlines. Text and control border contrast are checked automatically. Route render failures show a recoverable error screen without exposing technical details.

API mutation requests reject cross-site browser origins. Booking creation and cancellation have a separate per-user limit of 20 changes per minute; the existing IP-wide limit remains. Booking history is capped at 100 database records. The health response identifies whether persistence is temporary or database-backed.

The project still needs a dedicated Supabase project before live customer operations. The account currently exposes only unrelated school and distribution projects. Supabase project creation requires the user's organization selection; no existing project has been reused or changed.

## Remaining launch requirements

The Render deployment remains a demo. Do not advertise real availability or collect real customer payments yet.

1. Provision a dedicated Supabase project and apply migrations in staging. Verify customer isolation, schedule concurrency, restore procedures and authentication redirects against the real database.
2. Implement provider signup, approval, shop roles, portfolio upload moderation and calendar editing. Schedule changes must share the booking transaction lock.
3. Integrate a supported subscription payment provider with verified signed webhooks, event deduplication, renewal grace periods and reconciliation. No subscription revenue is currently collected.
4. Add durable notification jobs and appointment reminders. Define support, cancellations, provider suspensions and incident handling.
5. Test signed Android builds on real devices, including location permissions, sessions and loss of network. Native camera/photo uploads are outside this revision.
6. Move the real service to always-on capacity when required. The free Render service can sleep and its memory resets. Set a budget before changing paid hosting resources.
7. Add error monitoring, uptime alerts, measured traffic testing, and business-approved privacy and customer terms.

No measured Lighthouse, throughput or production service-level target is asserted by this release. Build size, automated checks and browser flow observations support the stated improvements; real traffic and device measurements are still required.

## Hero asset provenance

Generated with the built-in ImageGen tool. Final asset: apps/client/assets/hero-barbers.webp.

Prompt: Create a photorealistic editorial lifestyle website hero photograph, landscape 3:2 composition. A welcoming modern neighbourhood barbershop in Harare, Zimbabwe, two adult Black male clients getting their hair professionally cut by two Black barbers, one foreground barber carefully using clippers on a neat fade, second client and barber softly visible in background. Natural hands and realistic tools, clean capes, mirrors, warm daylight, muted olive green and warm cream interior, polished but authentic, candid calm atmosphere. Main foreground haircut clearly visible in center, composition works when cropped on mobile. No text, logos, watermarks, graphics or UI.
