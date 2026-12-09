# AZi Messenger

AZi Messenger is a separate, RTL private-messaging app using the shared AZi Supabase account. Its interface uses pearl-grey daylight surfaces and a smoky-navy night theme.

## Verified project configuration
- Supabase project contains the messaging tables: `direct_conversations`, `direct_messages`, `direct_message_media`, and `gaop_calls`.
- The `open_direct_conversation` and `register_direct_media_play` RPC functions are present.
- One-to-one calls use WebRTC with private Supabase Realtime Broadcast channels named `azi-call:<conversation-id>`. The `azi-webrtc-ice` Edge Function returns STUN servers and, when configured, short-lived TURN credentials.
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
- Test sign-in, messaging, attachments, and WebRTC audio/video calls using two separate accounts and two devices. TURN must be configured for reliable calls across restrictive NAT/firewall networks.
- Verify the cleanup job's recent execution results and confirm expired objects are removed from Storage.
- End-to-end encryption and push notifications are not implemented.
- Configure `TURN_URLS` and `TURN_SHARED_SECRET` as Supabase Edge Function secrets for a Coturn-compatible TURN service. Never put the TURN shared secret in browser code or GitHub. Without these secrets, the app falls back to public STUN and calls may fail on restrictive networks.
- The current Android workflow produces a debug APK; a signed release build and Play Protect investigation are still required before public distribution.

## Deployment
The web app is served from `/messenger/` in the AZi repository. A successful APK build does not prove that all app workflows work on real devices.


## Community and creator workspace update
- Messenger now includes group and channel views with public/private visibility, member roles, invitations, channel subscriptions, group messages, and owner-only channel publishing.
- Community tables and row-level security policies are defined in `supabase/migrations/20261210170000_azi_messenger_communities.sql` and `20261210180000_azi_messenger_community_controls.sql`.
- The app includes a three-lane animated contact-name ticker, a vertically scrollable quick menu, expanded image preview/download controls, and modern video download links.
- The creator dashboard reads the signed-in user's AZi video counts and any recorded creator earnings from the existing creator tables. It does not initiate payments or calculate unverified earnings.
- Group conference calls are not active yet. The current WebRTC call path is one-to-one; multi-participant conference requires a configured SFU media service and separate group-call signaling.
- Verify community creation, joining, invitations, role changes, media downloads, and dashboard access with at least two test accounts before public release.
