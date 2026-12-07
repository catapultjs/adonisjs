# Adonis Deploy

Deploy, roll back, and inspect AdonisJS 7 applications with [Catapult](https://catapultjs.com). Requires Node.js 24 or later.

## Installation

```sh
npm install @catapultjs/adonisjs
node ace configure @catapultjs/adonisjs
```

The configure hook creates `config/deploy.ts` and registers the Ace commands in `adonisrc.ts`. Edit the example host before running a deployment.

## Configuration

Choose one mode per project and define one or more named hosts.

For supported build settings, shared files and directories, and migration tasks, see the [Catapult AdonisJS recipe guide](https://catapultjs.com/guide/recipes/adonisjs).

```ts
import { defineConfig } from '@catapultjs/adonisjs'

export default defineConfig({
  mode: 'rsync',
  keepReleases: 5,
  hosts: [
    { name: 'web-1', ssh: 'deploy@web-1.example.com', deployPath: '/srv/my-app' },
    { name: 'web-2', ssh: 'deploy@web-2.example.com', deployPath: '/srv/my-app' },
  ],
  store: {
    shared_files: ['.env'],
  },
})
```

| Mode | Deployment |
| --- | --- |
| `rsync` | Syncs the local source and runs the AdonisJS build on each host. Requires rsync locally and remotely. The default excludes `.git`, `.env`, `.env.*`, and `node_modules`. A custom `rsync_excludes` replaces that list. |
| `git` | Fetches the repository and builds on each host. Set `branch` as a string on each host and optionally set the top-level `repository` to override the local Git origin. |
| `upload` | Builds the AdonisJS app and installs its production dependencies in a build container by default, then transfers the prepared release over SSH. |
| `compose` | Uses the project's Compose manifest and container image. Configure Catapult's Compose options in `store`, such as `container_image`, `compose_files`, and `compose_migrate`. |

For `rsync` and `git`, use a supported Node.js version on the remote hosts. The AdonisJS recipe runs database migrations by default. For an app without Lucid, or when migrations run separately, set `remove: ['ace:migration:run']` in the deployment config. With Compose, configure a migration job with `compose_migrate` if needed.

With `mode: 'upload'`, Catapult defaults to `build.location: 'container'` and builds for the target in a Docker or Podman container. Set `store.build: { location: 'local' }` to build directly on the deploy machine. Its OS and architecture must be compatible with the target when the app has native dependencies. The release runs on the target host with its own Node.js installation. In both cases the compiled server entry point is `current/bin/server.js`.

## Process management

Set `processManager: 'pm2'` or `processManager: 'systemd'` alongside `mode` with `git`, `rsync`, or `upload`. Both restart or reload the application after publication and after a rollback. Use one process manager for the configured hosts. Compose manages its services through its own stack.

- **PM2** must be installed for the SSH user on every target. Include an `ecosystem.config.cjs` at the release root. Set the application's working directory and entry point through the deployment's `current/` path, for example `/srv/my-app/current/build/bin/server.js`. Catapult reloads the configured processes and saves the process list.
- **systemd** requires the unit files to be installed on the targets before deployment. Set `store.systemd_service` for one unit or `store.systemd_services` for several, for example `['my-app.service', 'my-worker.service']`. Point the units at the app through `current/`. The SSH user needs permission to restart the units. Catapult uses `sudo` unless `store.systemd_use_sudo` is set to `false`.

`node ace status` includes the PM2 version or each configured systemd unit's state when available.

## Commands

```sh
node ace deploy --setup --host web-1 --host web-2
node ace deploy
node ace status
node ace rollback --host web-1
node ace rollback --host web-1 --release <release>
```

- **Deploy** runs the selected mode's deployment pipeline. Use `--setup` the first time you deploy to a host or path. It initializes the remote directories before deployment. If the application needs a shared `.env`, place it in `<deployPath>/shared/.env` before deploying.
- **Status** reports the active release, initialization, available runtime versions, revision, health and lock information, and service status. If an SSH check fails, Ace still displays the other hosts and exits with an error.
- **Rollback** restores the previous release by default. Use `--release` to select an available release. Database migrations must be managed separately.

Each command targets all configured hosts by default. Repeat `--host` to select specific hosts. Catapult processes hosts sequentially. If deployment fails on one host, earlier hosts may already be running the new release.

## Example app

The [example app](./example/adonisjs-app/README.md) uses the slim starter and installs a local archive of this package for deployment testing.
