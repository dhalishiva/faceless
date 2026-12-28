# Deployment

StoryLoop is a static site on Vercel. There is no backend or database to set up, and no environment variables to add.

## 1. Before you start
- A GitHub account with access to `dhalishiva/faceless` and a Vercel account connected to it.
- Cost: free on Vercel Hobby, which allows non-commercial use only. Ads, affiliate links or payments need Vercel Pro or another host.

## 2. Repository
1. Push to `main`. That branch is production.
2. GitHub Actions runs `npm run check` on each push. A green tick means it is safe.

## 3. Vercel project
The project `storyloop` is already linked to the repository. To recreate it:
1. In Vercel choose **Add New**, then **Project**, and import `dhalishiva/faceless`.
2. Leave every setting as it is. `vercel.json` sets the framework (Vite), build command (`npm run build`), output folder (`dist`), headers and routes.
3. Press **Deploy**. You should see a preview image of the yellow StoryLoop page.

## 4. Custom domain: storyloop.kriosity.in
1. In Vercel open the `storyloop` project, then **Settings**, then **Domains**, and add `storyloop.kriosity.in`.
2. Vercel shows the exact DNS record to create. It is normally a `CNAME` with the name `storyloop`. Copy the value Vercel shows.
3. In Hostinger open **Domains**, `kriosity.in`, then **DNS / Nameservers**, and add that record.
4. Wait for Vercel to show the domain as valid. HTTPS is set up for you.
5. In **Settings**, **Environment Variables**, add `SITE_URL` = `https://storyloop.kriosity.in` for Production, then redeploy. Share previews and the sitemap then use the new address.

## 5. Check a deploy
- [ ] The home page loads and the preview plays.
- [ ] `/nothing-here` shows "This page doesn't exist".
- [ ] **Try an example**, then **Generate voice**, finishes and plays with sound.
- [ ] **Create video** gives a file that plays on your phone.
- [ ] In the browser console, `crossOriginIsolated` is `true`.

## 6. Day to day
- **New version:** push to `main`. Other branches get their own preview link.
- **Roll back:** Vercel, project, **Deployments**, open the last good one, **Promote to Production**.
- **Logs:** build logs are inside each deployment. The app has no server logs because it has no server.
- **Backups:** the Git repository is the only thing to keep.

## 7. Troubleshooting
| Symptom | Fix |
|---|---|
| Build fails on `tsc` or `eslint` | Run `npm run check` locally and fix what it lists |
| Voice stuck at the start on the live site | Open the console. A CSP message means a needed address is missing from `connect-src` in `vercel.json` |
| Voice much slower than on localhost | COOP/COEP headers are missing. Check that `vercel.json` was deployed |
| Site asks visitors to log in to Vercel | **Settings**, **Deployment Protection**: production must be public |
