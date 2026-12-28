# Local setup and verification

- Use Node 22 and `npm ci` to match the Docker build. For a fresh `.env`, start from `.env.example` and keep `DATABASE_URL` in sync with `POSTGRES_*`.
- `npm run db:up` starts only PostgreSQL via `podman-compose`. Once ready, run `npm run db:migrate`, then `npm run db:seed`. The seed creates fixed-password accounts for local use. For production migrations and account setup, follow `DEPLOY.md` §4.
- Run `npm run dev` separately before `npm test`. E2E skips if the server is unreachable. It expects the seeded `el-buen-sabor` store and superadmin. Keep `TEST_BASE_URL` (default `http://localhost:3000`) and the test process’s `DATABASE_URL` pointed at the same disposable environment: tests write recovery tokens and delete test businesses directly through Prisma.
- Check the production build separately: `npx prisma generate`, then `npm run build`, then `node --test --test-name-pattern='^Build standalone' tests/qa-regresion.test.mjs`. This test silently passes if `.next/standalone` is absent.
- For a server-free check: `node --test --test-name-pattern='^whatsapp' tests/qa-regresion.test.mjs`.

# Application boundaries

- `src/middleware.js` covers `/panel` and `/admin` only. Use `requireNegocioSession()` in `/api/privado` and `requireSuperadminSession()` in `/api/admin` (both from `@/lib/auth`). Scope private business queries and mutations to `session.negocioId`.
- `src/app/(publico)/tienda/[slug]/page.js` queries Prisma directly and passes products to `CatalogoTienda`. Check both this query and `/api/publico/[slug]` routes when changing catalog visibility or product fields.
- Read runtime URLs, support numbers and pricing through `src/lib/env.js`. The standalone regression check guards against baking local values into production bundles.
- For UI work, see `docs/design-system.md` and `src/components/ui/`. Keep copy in everyday Latin American Spanish and reserve WhatsApp green for WhatsApp actions.
