# TrustPause Static Deployment Guide

TrustPause is a client-side React + TypeScript + Vite static web application. It requires **no backend server, no database, and no paid API keys** to run the core intent-comparison and fraud-indicator engine.

## 1. Local Production Verification

Before deploying, verify the TypeScript check, test suite, and production bundle locally:

```bash
npm install
npm test
npm run build
npm run preview
```

Open the local preview URL shown by Vite and confirm there are no browser console errors or CSP violations.

## 2. Option A: Deploy to Vercel

The repository includes [`vercel.json`](../vercel.json) with security headers (`Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy`).

1. Push your repository to GitHub/GitLab/Bitbucket.
2. In the Vercel dashboard, select **Add New Project** and import your repository.
3. Confirm build settings:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Leave all optional environment variables unset unless you intentionally add opt-in integrations later.
5. Deploy over HTTPS.

## 3. Option B: Deploy to Netlify

1. In Netlify, select **Add new site -> Import an existing project**.
2. Set:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
3. Configure equivalent HTTP security headers in Netlify's `_headers` or `netlify.toml` matching the headers in `vercel.json`.

## 4. Security Notes for Hosting

- Always serve over **HTTPS** in production.
- Do not enable server-side request logging of query parameters or add third-party analytics SDKs.
- Keep `.env` files out of version control (already excluded by `.gitignore`).
