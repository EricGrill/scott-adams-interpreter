This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy

Since 2026-12-20 https://scottadams.ericgrill.com runs on Coolify on the DigitalOcean droplet lando, not Vercel. The home repo is GitLab `eric/scott-adams-interpreter`; GitHub `EricGrill/scott-adams-interpreter` is a backup copy published from GitLab every 5 minutes.

A push to protected `master` on GitLab builds `deploy/Dockerfile` (Next.js `output: "standalone"`), pushes it to the GitLab registry and releases it with kamino's `coolify-release scottadams <sha>` (see `.gitlab-ci.yml` and `deploy/coolify/docker-compose.yml`). `/version.json` names the released commit. DNS is Cloudflare (ericgrill.com, proxied, SSL mode Full); Traefik on lando holds the Let's Encrypt certificate.
