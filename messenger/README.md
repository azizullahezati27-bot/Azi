# AZi Messenger

AZi Messenger is a separate, RTL private-messaging app using the shared AZi Supabase account. Its interface uses pearl-grey daylight surfaces and a smoky-navy night theme.

## Verified project configuration
- Supabase project contains the messaging tables: `direct_conversations`, `direct_messages`, `direct_message_media`, and `gaop_calls`.
- The `open_direct_conversation` and `register_direct_media_play` RPC functions are present.
- The `gaop-call-token` Edge Function is deployed with JWT verification enabled. It checks the authenticated user, call membership, and accepted call state before issuing a short-lived LiveKit token.
- The `aziwish-media-cleanup` Edge Function is deployed. The active `pg_cron` job named `aziwish-media-cleanup-every-10-seconds` invokes it every 10 seconds using a Vault-held token.
- Private media is stored in `aziwish-private-media`; RLS policies restrict access to conversation members.

## App behavior
- Sign-in only: users must use their existing AZi account. New account registration is done in the main AZi app.
- The conversation list is limited to contacts with message, media, or call activity.
- Text messages and media use Supabase with realtime updates.
- Images, videos and documents are scheduled for deletion after 12 hours. Voice messages use server-side playback counting and expiry scheduling.
- Location sharing prepares a map link; the user must press Send.
- The service worker caches only same-origin static app assets. It does not cache Supabase/API responses, signed media, or authenticated data.

## Remaining release checks
- Test sign-in, messaging, attachments, and audio/video calls using two separate accounts and two devices.
- Verify the cleanup job's recent execution results and confirm expired objects are removed from Storage.
- End-to-end encryption and push notifications are not implemented.
- The current Android workflow produces a debug APK; a signed release build and Play Protect investigation are still required before public distribution.

## Deployment
The web app is served from `/messenger/` in the AZi repository. A successful APK build does not prove that all app workflows work on real devices.
