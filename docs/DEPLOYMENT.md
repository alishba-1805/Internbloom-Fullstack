# InternBloom deployment

## Prepare a separate Atlas database

1. Create a dedicated Atlas project or cluster for synthetic grading data. Select a plan you are authorised to use.
2. Create a database user restricted to `internbloom_fullstack` with only the read/write permissions the application requires. Use an authorised setup identity for creating collections and indexes if those operations are separated.
3. Set the Atlas IP access list to the approved deployer and application egress networks. Confirm the Vercel plan’s egress options before allowing hosted traffic. Use TLS and a dedicated strong database password. [Atlas connection setup](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/) · [Atlas IP access list](https://www.mongodb.com/docs/atlas/security/ip-access-list/)
4. Copy the Atlas driver URI, change its database path to `/internbloom_fullstack`, and retain the options supplied by Atlas. Percent-encode URI-special characters in credentials. Put the URI in `DATABASE_URL` privately and verify the host and database name.
5. Load the setup values from a private, ignored local environment file while preserving the existing local demo configuration. Confirm the Atlas host and the `internbloom_fullstack` database before running `npx prisma validate`, `npx prisma generate`, and `npx prisma db push`. Pause for review if Prisma reports a potentially destructive change. Seed once with `npx prisma db seed` for a dedicated synthetic grading database. Set distinct private values for `DEMO_ACCOUNT_PASSWORD`, `DEMO_EMPLOYER_PASSWORD`, and `DEMO_ADMIN_PASSWORD` in the seed environment only.

## Publish on GitHub and Vercel

Release 1 uses the [semester GitHub repository](https://github.com/alishba-1805/Internbloom-Fullstack) on `main`. Verify that `gh api user --jq ".login"` returns `alishba-1805` before authorized remote writes. Use `https://github.com/alishba-1805/Internbloom-Fullstack.git` as the semester app’s remote.

After deployment authorization, import the semester repository into a separate Vercel project named `internbloom-fullstack`. Choose Next.js, Node.js 24, production branch `main`, and repository root `./`. Add `DATABASE_URL`, a generated `AUTH_SECRET`, and the canonical HTTPS deployment origin in `AUTH_URL`. Generate a secret locally using `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"`. The install step generates Prisma Client. The build runs `npm run build`. Schema changes and demo seeding are separate manual steps. [Vercel Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) · [Vercel environment variables](https://vercel.com/docs/environment-variables)

## Optional provider integrations

- In Google Cloud, create a Web application OAuth client with the consent screen appropriate for grading. Add the exact local redirect URI `http://localhost:3000/api/auth/callback/google` and the exact deployed URI `https://<actual-domain>/api/auth/callback/google`. Use `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET` privately. Test a new verified student identity and an email conflict. [Auth.js Google provider](https://authjs.dev/getting-started/providers/google)
- Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` using a dedicated Cloudinary product environment. Upload a PNG, JPEG and WebP under 2 MB through an assigned employer’s company page. Confirm the image appears on the public profile, a replacement updates the record, and an unrelated employer cannot edit the company. [Cloudinary Node.js upload](https://cloudinary.com/documentation/node_image_and_video_upload)

Open the live URL in a private window and verify catalogue reads, Credentials login, role redirects, saved internship persistence, a synthetic application and its review, API access control, and the four viewport widths. Verify optional OAuth and image upload only after real credentials are configured. Record the tested URL and date in the README and test report.
