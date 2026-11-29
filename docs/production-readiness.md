# Production readiness

## Delivered in this revision

- Generated editorial barbershop hero with two clients getting haircuts. The photograph is illustrative, not a claim that the pictured people are registered providers. A 1200 by 800 WebP of approximately 86 KB ships with the app. Expo Image prioritises and caches it.
- Name, shop and area search; nearest, price and rating sort; saved barbers on the device; 14 day appointment shortcut strip; cancellation confirmation.
- Request cancellation and keyed responses prevent obsolete search and availability results replacing current selections. Booking confirmation is disabled when its slot is absent from the current availability response.
- Demo sessions use independently signed HttpOnly cookies. Customers cannot read or cancel another session's appointments. Demo memory is bounded and expires old records. This is not durable account storage.
- Explicit Content Security Policy, immutable cache headers for fingerprinted assets, no-cache HTML, no-store API responses and request identifiers.
- Readable formatted source, lint, TypeScript, build and API privacy checks.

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
