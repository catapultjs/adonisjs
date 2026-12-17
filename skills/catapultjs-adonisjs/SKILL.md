---
name: catapultjs-adonisjs
description: Configure and maintain AdonisJS 7 deployments with @catapultjs/adonisjs. Use for config/deploy.ts, the start/deploy.ts command loader and registerTasks hook, and Ace deploy commands for setup, deployment, inspection, and rollback.
metadata:
  version: '2026-12-17.1'
---

# Catapult for AdonisJS

Check the app's `package.json`, `adonisrc.ts`, `config/deploy.ts`, and `start/deploy.ts` before changing the deployment. Match the installed package version when consulting the [package README](https://github.com/catapultjs/adonisjs) or checking command options with `node ace deploy:<command> --help`.

Read the [configuration reference](references/config.md) when writing or reviewing `config/deploy.ts`. It lists every public field and the store keys used by the built-in modes and process managers.

## Installation and wiring

- The package targets AdonisJS 7 and Node.js 24+. Run `node ace add @catapultjs/adonisjs --dev` from the development checkout to install and configure it. For an existing installation, use `node ace configure @catapultjs/adonisjs`.
- Keep `() => import('./start/deploy.js')` in `adonisrc.ts`. Preserve the generated loader's optional command resolution so a release installed with `npm ci --omit=dev` can boot and run its other Ace commands. When upgrading, replace obsolete deployment loader registrations and preserve the existing deployment settings.
- Use `import type { DeployConfig } from '@catapultjs/adonisjs'` and `export default { … } satisfies DeployConfig` in `config/deploy.ts`. The type-only import keeps the compiled config loadable when the deployment dev dependency is omitted.

## Choose the mode and runtime

Preserve the existing mode unless the task calls for a change. For new configs, use unique host names and obtain the SSH target and deployment path from project configuration or the user.

| Mode | Delivery and build | Server entry point |
| --- | --- | --- |
| `rsync` | Sync local source and build on the target. Custom `store.rsync_excludes` replaces the defaults (`.git`, `.env`, `.env.*`, `node_modules`). | `current/build/bin/server.js` |
| `git` | Fetch source and build on the target. Set `branch` on each host. Top-level `repository` overrides the local Git origin. | `current/build/bin/server.js` |
| `upload` | Build and install production dependencies in a build container by default, then upload the prepared release. Set `store.build.location` to `local` for a compatible local build environment. The app runs with the target's Node.js installation. | `current/bin/server.js` |
| `compose` | Deploy services from the project's Compose manifest and image. Use `store.compose_migrate` if a migration job is needed. | Defined by Compose |

For native releases, `processManager` can be `pm2` or `systemd`. PM2 needs `ecosystem.config.cjs` at the release root. With systemd, provision the units on the targets and set `store.systemd_service` or `store.systemd_services`. Omit `processManager` for Compose.

For a shared production environment, include `.env` in `store.shared_files` and provision it at `<deployPath>/shared/.env`. Custom shared and writable directory arrays replace recipe defaults. Native modes include Lucid migrations by default. Use `remove: ['ace:migration:run']` when the app has no Lucid or runs migrations separately.

## Extend and inspect the pipeline

Export a typed `RegisterTasks` callback from `start/deploy.ts` alongside the command loader. It receives the Catapult task API after the mode and process manager are configured. Dynamically import optional recipes inside the callback using `@catapultjs/adonisjs/recipes/caddy` or `@catapultjs/adonisjs/recipes/redis`. Use `before` or `after` to place custom tasks, and inspect the resulting order with `node ace deploy:pipeline`.

Run `node ace list` to verify registration and `node ace deploy:list:tasks` to discover registered tasks. Use `--json` for machine-readable pipeline, task, and release listings.

For a new target, `node ace deploy:setup --host <name>` prepares the deployment directories before provisioning shared files. `node ace deploy:deploy --setup --host <name>` initializes the target and immediately deploys. Deploy, setup, rollback, status, task, run, and the interactive release listing prompt for hosts when several are configured and you omit `--host`. For automation, pass `--host` once per target. The JSON release listing targets all configured hosts by default. `deploy:ssh` selects one host.

Use `deploy:list:releases` before selecting a specific rollback release. `deploy:rollback` switches the application release. Database schema changes need their own rollback procedure.
