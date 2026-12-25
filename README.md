# SonicRise web

Next.js website, client portal and studio panel. It needs the API from `sonic-rise-api`.

## Run it

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Studios and addresses

Each studio has its own address: `<slug>.<NEXT_PUBLIC_BASE_DOMAIN>`. Locally, set the base domain to
`localhost` and open `http://<slug>.localhost:3000`. `NEXT_PUBLIC_DEFAULT_STUDIO` is shown on the bare domain.

| Page | For |
| --- | --- |
| `/` | Public website and booking |
| `/portal` | Clients: bookings, files, invoices, split sheets |
| `/admin` | Studio team (the menu depends on the role) |
| `/platform/login` | Platform admin: add and suspend studios |

## Languages

Texts are in `src/lib/i18n` (`en`, `fr`, `rw`). The Kinyarwanda texts are a draft and need a native speaker's review.

## Check before pushing

```bash
npx tsc --noEmit
npx eslint src
npm run build
```
