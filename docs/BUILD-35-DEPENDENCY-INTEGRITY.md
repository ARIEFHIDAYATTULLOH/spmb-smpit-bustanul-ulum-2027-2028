# BUILD 35 — Dependency Manifest Integrity & Safe Lockfile Generation

## Scope

BUILD 35 improves dependency setup without fabricating package metadata. It adds an offline manifest audit and makes lockfile generation recoverable if npm fails halfway through.

## Commands

```powershell
npm run setup:manifest
npm run setup:registry
npm run setup:lockfile
npm run setup:manifest
npm run setup:install
```

- `setup:manifest` is offline. It checks project identity, dependency declarations, Prisma CLI/client major alignment, Next.js/ESLint config alignment, React/React DOM alignment, and lockfile identity/version/root dependency parity.
- `setup:registry` explicitly runs `npm ping`; it requires network access and is not called automatically by tests or installation.
- `setup:lockfile` runs npm `install --package-lock-only --ignore-scripts`, with bounded retry/timeout settings. A prior lockfile is backed up and restored if npm fails or the generated lockfile does not match `package.json`. Partial output is removed when there was no prior lockfile.
- `setup:install` runs `npm ci` only after lockfile validation.

## Network failure guidance

If registry checks fail, verify internet access, DNS, proxy/VPN, and `npm config get registry`. The standard public registry is `https://registry.npmjs.org/`. Do not paste tokens or credential-bearing registry URLs into chat or commit them to `.npmrc`. Retry lockfile generation only after connectivity is restored.

## Current build-environment result

Node.js 22.16.0 and npm 10.9.2 are available. An offline lockfile attempt returned `ENOTCACHED` for `@aws-sdk/client-s3`; the npm cache does not contain the required metadata. The project therefore still has no generated `package-lock.json`, and `npm ci`, TypeScript, ESLint, Prisma CLI validation, and production build remain blocked pending registry access.

## Safety boundary

This build does not install dependencies, run database migrations, connect to PostgreSQL, or create environment secrets. The registry check is opt-in. Never fabricate or hand-write a lockfile.

## BUILD 35 QA record

- `npm run test:all`: 107/107 PASS.
- `npm run qa:schema`: PASS; 33 models, 23 enums, six active migrations, zero warnings.
- `npm run qa:auth-audit`: 37/37 admin API routes contain module guards (static source coverage only).
- `npm run qa:preinstall`: 6 PASS, 4 WARN, 0 FAIL.
- JavaScript syntax checks across `scripts/` and `tests/`: PASS.
- `npm run setup:manifest`: expected exit 2 because the lockfile is absent; dependency alignment checks found no errors.
- `npm install --package-lock-only --ignore-scripts --no-audit --no-fund --offline`: blocked with `ENOTCACHED` for `@aws-sdk/client-s3`; no partial lockfile remains.
- Not run: `npm ci`, Prisma CLI validation/generation, PostgreSQL, TypeScript, ESLint, production build, browser E2E.
