# Google Sign-In setup for DigiHub

## Implemented client flow

The web account panel now exposes **Continue with Google** through Supabase Auth:

- Uses `supabase.auth.signInWithOAuth({ provider: "google" })`.
- Returns to the current web origin after OAuth.
- Uses the existing persisted Supabase session; the app's auth-state listener then loads the signed-in user's cloud data.
- Does not send an email OTP and therefore does not consume the Resend email quota.
- Email/password registration and sign-in remain available.

The web and native Android client flows are implemented. Android uses a custom deep link (`app.digihub://login-callback`) and a PKCE authorization-code exchange; the verifier is stored using the existing Android-Keystore-backed encrypted token store. Both platforms still require provider configuration and real-device/browser testing.

## Required one-time provider configuration

Google sign-in will not work in a deployed environment until the provider is configured in both Google Cloud and Supabase.

1. In Google Cloud Console, create or select a project and configure the OAuth consent screen.
2. Create an OAuth Client ID of type **Web application**.
3. In Supabase Dashboard, open **Authentication → Providers → Google** and enable Google.
4. Copy the Supabase-provided callback URL shown in that provider panel. Add that exact URL to **Authorized redirect URIs** in the Google OAuth client. For this project it is expected to have the form:
   `https://cxhoyoeqmgnbsbpnkqsc.supabase.co/auth/v1/callback`
   Always copy the exact current value from the Supabase dashboard rather than relying on this example.
5. Paste the Google OAuth Client ID and Client Secret into the Supabase Google provider settings and save. Do not put the client secret in this repository, Vite environment variables, Android assets, or chat.
6. In **Authentication → URL Configuration**, add each real DigiHub web origin to the redirect allow list, including the production origin and any development origin actually used (for example `http://localhost:5173`). Also add the exact Android callback `app.digihub://login-callback` to **Additional Redirect URLs**.
7. Test web first-time account creation and returning-user sign-in. For Android, install the debug APK, start Google sign-in, complete it in the system browser, and verify the app receives the callback and stores a valid session.

## Security notes

- Keep the Google OAuth Client Secret only in Supabase provider configuration.
- Keep the Supabase publishable key in client code; never use a service-role or secret key in the browser.
- Do not treat Google profile metadata as authorization. DigiHub roles remain server-controlled.
- Google sign-in does not remove the email OTP path. Users who choose email verification still depend on the configured transactional email provider and its sending limits.
- Configure consent-screen audience, authorized domains and production origins accurately. Do not use an unverified or unrelated redirect domain.


## Android implementation details

- OAuth is launched in the external browser using Supabase Auth's Google provider endpoint.
- The Android app generates a PKCE verifier and SHA-256 challenge for each attempt.
- The verifier is encrypted with the existing Android Keystore-backed token store; it is not placed in an intent or URL.
- Supabase redirects to `app.digihub://login-callback`; the app exchanges the one-time authorization code using the PKCE verifier and saves the resulting Supabase session.
- The Android manifest registers the callback scheme and host. The exact same callback must be in Supabase's redirect allow list.
