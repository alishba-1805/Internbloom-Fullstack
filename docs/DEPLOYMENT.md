# InternBloom deployment

## Prepare a separate Atlas database

1. Create a dedicated Atlas project or cluster for synthetic grading data. Select a plan you are authorised to use.
2. Create a database user restricted to `internbloom_fullstack` with only the read/write permissions the application requires. Use an authorised setup identity for creating collections and indexes if those operations are separated.
3. Set the Atlas IP access list to the approved deployer and application egress networks. Confirm the Vercel plan’s egress options before allowing hosted traffic. Use TLS and a dedicated strong database password. [Atlas connection setup](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/) · [Atlas IP access list](https://www.mongodb.com/docs/atlas/security/ip-access-list/)
4. Copy the Atlas driver URI, change its database path to `/internbloom_fullstack`, and retain the options supplied by Atlas. Percent-encode URI-special characters in credentials. Put the URI in `DATABASE_URL` privately and verify the host and database name.
5. Load the setup values from a private, ignored local environment file while preserving the existing local demo configuration. Confirm the Atlas host and the `internbloom_fullstack` database before running `npx prisma validate`, `npx prisma generate`, and `npx prisma db push`. Pause for review if Prisma reports a potentially destructive change. Seed once with `npx prisma db seed` for a dedicated synthetic grading database. Set distinct private values for `DEMO_ACCOUNT_PASSWORD`, `DEMO_EMPLOYER_PASSWORD`, and `DEMO_ADMIN_PASSWORD` in the seed environment only.

### Hosted verification on a development machine

Keep the local replica-set connection in `.env` and Atlas credentials in the ignored `.env.hosted`. Load `.env.hosted` explicitly into the child process environment for Prisma and Next.js. Next.js and Prisma still report their conventional `.env` loading, but values already set in the process take precedence. On Windows, keep `node_modules/.bin` on the seed process's PATH so Prisma can invoke the project’s `tsx`.

For a local Atlas-backed demonstration use `AUTH_URL=http://localhost:3000`. Keep the hosted demo passwords in the private setup file. The verified Atlas setup authenticated over TLS with a database-scoped `readWrite` account. See the [Atlas test results](TEST_REPORT.md#release-2-atlas-verification).

## Publish on GitHub and Vercel

The final product release is on `main`, building on the Release 2 baseline `a058e3c6d3d13d4b0770044f6ecc47c44f8ac81d`. The separate Hobby project runs Node.js 24 in Mumbai and serves `https://internbloom-fullstack.vercel.app`. The existing Atlas network policy allowed production reads and writes. [Semester GitHub repository](https://github.com/alishba-1805/Internbloom-Fullstack) · [Live deployment](https://internbloom-fullstack.vercel.app) Verify that `gh api user --jq ".login"` returns `alishba-1805` before authorized remote writes. Use `https://github.com/alishba-1805/Internbloom-Fullstack.git` as the semester app’s remote.

After deployment authorization, connect the authorized GitHub account to Vercel and grant the GitHub integration access to the semester repository. Import it into a separate project named `internbloom-fullstack`. Choose Next.js, Node.js 24, production branch `main`, and repository root `./`. Add `DATABASE_URL`, a separate production `AUTH_SECRET`, and the canonical HTTPS deployment origin in `AUTH_URL` under Production environment variables. Private preparation stores the production secret in the ignored `.env.production.hosted`. The install step generates Prisma Client. The build runs `npm run build`. Schema changes and demo seeding are separate manual steps. [Vercel Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) · [Vercel environment variables](https://vercel.com/docs/environment-variables)

Before testing the deployment, confirm which outbound addresses Atlas should allow for Vercel. The local IP entry covers laptop traffic. Vercel's static outbound IP feature is available on Pro and Enterprise, so select the network policy before making Atlas access-list changes. [Vercel backend egress](https://vercel.com/academy/optimize-your-vercel-account/backend-egress)

## Optional provider integrations

- Use `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET` privately. The local Web client uses `http://localhost:3000` and `http://localhost:3000/api/auth/callback/google`. Configure the production Web client with the canonical HTTPS origin and exact redirect URI `https://internbloom-fullstack.vercel.app/api/auth/callback/google`. If the consent app uses Testing mode, authorize the Google accounts that will exercise the grading flow. [Auth.js Google provider](https://authjs.dev/getting-started/providers/google)
- Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` using a dedicated Cloudinary product environment. Upload a PNG, JPEG and WebP under 2 MB through an assigned employer’s company page. Confirm the image appears on the public profile, a replacement updates the record, and an unrelated employer cannot edit the company. [Cloudinary Node.js upload](https://cloudinary.com/documentation/node_image_and_video_upload)

Open the live URL in a private window and verify catalogue reads, Credentials login, role redirects, saved internship persistence, a synthetic application and its review, API access control, and the four viewport widths. Verify optional OAuth and image upload only after real credentials are configured. Record the tested URL and date in the README and test report.
