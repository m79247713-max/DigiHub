# DigiHub Web Deployment

The web app is built with Vite and currently uses the repository Pages base path `/DigiHub/`.

## GitHub Pages setup

1. Open the repository settings.
2. Go to **Pages**.
3. Set **Build and deployment** source to **GitHub Actions**.
4. Add the following repository Actions secrets under **Settings → Secrets and variables → Actions**:
   - `VITE_SUPABASE_URL`: the Supabase project URL.
   - `VITE_SUPABASE_ANON_KEY`: the Supabase publishable/anon key used by the browser client. Never put a service-role key in the web build.
5. Merge the reviewed deployment workflow into `main`. A push to `main` that changes `apps/web/**` or the deployment workflow starts the build and deployment.
6. After the first successful deployment, open the Pages URL shown in the workflow's `deploy` job. For this repository the expected project-site path is `/DigiHub/`.

## Supabase authentication

After the final public URL is known, add that exact URL to Supabase **Authentication → URL Configuration → Redirect URLs**. Also verify the Google OAuth provider's allowed redirect configuration. Keep the Supabase Auth callback URL (the Supabase project's callback endpoint) configured in the Google Cloud OAuth client; the browser site's return URL belongs in Supabase's redirect allow-list.

## Validation checklist

- Open the public Pages URL in a private browser window and on a second device.
- Confirm the browser can load the site assets (no 404s under `/DigiHub/`).
- Test email and Google sign-in, sign-out, and a protected page.
- Confirm the browser client uses only the anon/publishable key.
- Check the GitHub Actions deployment run and browser console for errors.

GitHub Pages hosts the static frontend only. Supabase remains the backend for Auth, database, and storage. No production database migrations are run by this deployment workflow.
