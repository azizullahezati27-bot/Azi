# AZi — Social Network

AZi is a mobile-friendly Persian/Dari social-network web app.

## Live app

After GitHub Pages is enabled for the `main` branch with `/(root)`, open:

`https://azizullahezati27-bot.github.io/Azi/`

## Implemented

- Responsive RTL interface for mobile and desktop
- Supabase email sign-up and sign-in
- User profile records in the AZi-specific profile table
- Online public feed with text and image posts
- Image upload to the `azi-app-media` Storage bucket (JPEG, PNG, WebP, GIF; max 5 MB)
- Likes, comments, saved posts, search, share, and deleting your own posts
- Mutual-follow friends list and live notifications for AZi likes, comments, new followers, and private messages
- Light and dark themes
- Row Level Security policies on AZi app tables and media uploads

## Backend arrangement

AZi currently uses the existing Supabase project configured for this account:

- Project ref: `vwapnekvffclveogeqkm`
- AZi app tables: `azi_app_profiles`, `azi_app_posts`, `azi_app_comments`, `azi_app_post_likes`, `azi_app_calls`
- Private conversation membership: `direct_conversations`; platform private messages: `azi_app_messages`
- Storage bucket: `azi-app-media`

AZi's application data is separated by table and storage-bucket names. Existing AZI-wish tables and records were not deleted or renamed. **Supabase Auth is project-wide**, so accounts registered in another app using this exact Supabase project may share the same authentication identity. AZi's profile and social content remain in its own `azi_app_*` tables.

## Setup / security

1. The database schema and storage policies are in `supabase/schema.sql`.
2. The browser uses only the Supabase publishable key. Never put a `service_role` key or secret key in browser code, GitHub, or a public repository.
3. Email confirmation behavior is controlled by the Supabase Auth settings. If confirmation is enabled, a new user must confirm the email before signing in.
4. Public posts and public feed images are readable by anyone. Users can create, update, or delete only their own posts; comments and likes require an authenticated user. Storage uploads are restricted to the signed-in user's own folder.
5. Configure the Supabase Auth Site URL and Redirect URLs to include the GitHub Pages address above.

## Social activity notifications

The migration `supabase/migrations/20261209130000_azi_social_activity_notifications.sql` adds secure database-triggered notifications to the existing `azi_notifications` table and enables Supabase Realtime delivery. The app reads only the signed-in user's notifications and supports marking them as read.

## Private messaging and WebRTC calls

The main AZi platform includes private one-to-one messages and audio/video call controls. Calls use WebRTC peer connections and private Supabase Realtime Broadcast channels named `azi-call:<conversation-id>`. A call creates or reuses the matching `direct_conversations` row so channel authorization is limited to the two members. Call status is stored in `azi_app_calls`; SDP offers/answers and ICE candidates are sent only through the private Realtime channel.

The authenticated `azi-webrtc-ice` Edge Function returns public STUN configuration and can issue one-hour TURN credentials for a Coturn-compatible service. Configure `TURN_URLS` and `TURN_SHARED_SECRET` as Edge Function secrets to enable TURN. Never put the shared secret in browser code or GitHub. Without TURN, direct calls may fail on restrictive NAT/firewall networks. HTTPS and microphone/camera permission are required.

## Not yet included

SMS/phone-number authentication, live streaming, end-to-end encryption, and a signed public Android/iOS release are not included. Debug mobile builds and online call flows still require two-account, two-device testing before public release.

## Local development

Open `index.html` through a local web server (not necessarily by double-clicking the file) or publish with GitHub Pages. The page loads Supabase JS v2 from jsDelivr, so an internet connection is required.


## Android and iOS builds

AZi uses Capacitor to package the hosted AZi application for mobile devices.

- **Android:** the GitHub Actions workflow builds an installable debug APK. Download the `AZi-Main-App-v1.0.2-debug-APK` artifact from the successful Android workflow run. A public release APK or Google Play AAB requires a protected signing key.
- **iOS:** the iOS workflow builds an unsigned iOS Simulator app artifact. This supports simulator testing and project validation. Installing on a physical iPhone or distributing through TestFlight/App Store requires Apple signing credentials and an Apple Developer account.

The app currently loads the hosted AZi website from GitHub Pages. A successful native wrapper build does not by itself verify every online feature or backend workflow on a physical device.
