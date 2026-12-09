# AZi push notifications setup

The AZi web app now supports installable PWA registration and browser push subscriptions. The Edge Function `azi-push` is deployed and the `azi_push_subscriptions` table is protected by row-level security.

## One-time Supabase configuration

In Supabase Dashboard → Project Settings → Edge Functions → Secrets, add:

- `AZI_VAPID_PUBLIC_KEY`: `BKZVwgO1Wt7t0A76c-dDTl_2W3NCkA2adiT8zAS21efcTArsMLOrqI4i9joXNHW8Fsp_-WKHjKXNgJ-251F8bSQ`
- `AZI_VAPID_PRIVATE_KEY`: generate/set the matching private key supplied to the project owner. Never commit this value to GitHub.

The Edge Function also uses Supabase's built-in `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` environment variables.

## Database webhook

In Supabase Dashboard → Database → Webhooks, create an HTTP webhook:

- Table: `public.azi_notifications`
- Event: `INSERT`
- Method: `POST`
- URL: `https://vwapnekvffclveogeqkm.supabase.co/functions/v1/azi-push`
- Headers: `Content-Type: application/json` and `Authorization: Bearer <service_role_key>`

Use the dashboard option to add the service-role authorization header if available. Do not put the service-role key in the website or GitHub repository. Keep JWT verification enabled for the Edge Function.

## Enable on Android

1. Open https://azizullahezati27-bot.github.io/Azi/ in Chrome.
2. Sign in to AZi and open Notifications.
3. Tap **Enable phone notifications** and allow the browser permission.
4. For an app-like launch, use Chrome → menu → **Add to Home screen** or **Install app**.

The web push permission and subscription are device/browser-specific. Android Chrome must allow notifications for the AZi site.
