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
- Light and dark themes
- Row Level Security policies on AZi app tables and media uploads

## Backend arrangement

AZi currently uses the existing Supabase project configured for this account:

- Project ref: `vwapnekvffclveogeqkm`
- AZi app tables: `azi_app_profiles`, `azi_app_posts`, `azi_app_comments`, `azi_app_post_likes`
- Storage bucket: `azi-app-media`

AZi's application data is separated by table and storage-bucket names. Existing AZI-wish tables and records were not deleted or renamed. **Supabase Auth is project-wide**, so accounts registered in another app using this exact Supabase project may share the same authentication identity. AZi's profile and social content remain in its own `azi_app_*` tables.

## Setup / security

1. The database schema and storage policies are in `supabase/schema.sql`.
2. The browser uses only the Supabase publishable key. Never put a `service_role` key or secret key in browser code, GitHub, or a public repository.
3. Email confirmation behavior is controlled by the Supabase Auth settings. If confirmation is enabled, a new user must confirm the email before signing in.
4. Public posts and public feed images are readable by anyone. Users can create, update, or delete only their own posts; comments and likes require an authenticated user. Storage uploads are restricted to the signed-in user's own folder.
5. Configure the Supabase Auth Site URL and Redirect URLs to include the GitHub Pages address above.

## Not yet included

This web version does not currently provide SMS/phone-number authentication, private messaging, voice/video calls, live streaming, push notifications, a native Android APK, or a moderation/admin console. These require additional providers, server-side workflows, and testing before production release.

## Local development

Open `index.html` through a local web server (not necessarily by double-clicking the file) or publish with GitHub Pages. The page loads Supabase JS v2 from jsDelivr, so an internet connection is required.


## Android APK

This repository includes a Capacitor Android wrapper for the hosted AZi web application. The wrapper opens the HTTPS AZi site and allows navigation to the integrated AZi Messenger on the same GitHub Pages host.

To build an installable debug APK, open **Actions → Build AZi Android APK → Run workflow**. When the workflow completes, download the `AZi-Android-debug-APK` artifact and extract `app-debug.apk`.

The debug APK is for installation/testing. A distributable release APK or Google Play AAB requires a separately configured signing key. Keep signing credentials in GitHub Actions secrets; never commit them to this repository.
