<p align="center">
  <a href="https://catapultjs.com">
    <img src="https://catapultjs.com/icon-512.png" alt="Catapult logo" width="96" height="96">
  </a>
</p>

<h1 align="center">AdonisJS Deploy</h1>

<p align="center">
  Deploy, roll back, and inspect AdonisJS 7 applications with <a href="https://catapultjs.com">CatapultJS</a>.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@catapultjs/adonisjs"><img src="https://img.shields.io/npm/v/@catapultjs/adonisjs" alt="npm version"></a>
  <a href="https://nodejs.org"><img src="https://img.shields.io/node/v/@catapultjs/deploy" alt="node version"></a>
  <a href="https://github.com/catapultjs/adonisjs/actions/workflows/checks.yml"><img src="https://github.com/catapultjs/adonisjs/actions/workflows/checks.yml/badge.svg" alt="GitHub Actions checks"></a>
</p>

## Installation

Requires Node.js 24 or later.

```sh
npm install --save-dev @catapultjs/adonisjs
node ace configure @catapultjs/adonisjs
```

You can run both steps with `node ace add @catapultjs/adonisjs --dev`. The configure hook uses the AdonisJS assembler to register the loader in `adonisrc.ts`. Run it from your development checkout with development dependencies installed.

It generates `config/deploy.ts` and `start/deploy.ts`. The loader makes the `deploy:*` command group available whenever the package is installed, including in CI with `NODE_ENV=production`. After `npm ci --omit=dev`, the application can still boot and run its other Ace commands.

### Upgrade an existing installation

1. Install the updated package with `npm install --save-dev @catapultjs/adonisjs` and run `node ace configure @catapultjs/adonisjs` to generate the loader. The configure hook keeps your existing deployment config.
2. In `adonisrc.ts`, remove the previous deployment loader (`@catapultjs/adonisjs/commands` or `./start/deploy_commands.js`) and keep `() => import('./start/deploy.js')` alongside your other command loaders.
3. In `config/deploy.ts`, keep your hosts and settings. Replace the `defineConfig` runtime import and call with `import type { DeployConfig }` and `export default { … } satisfies DeployConfig`, as shown below. The type-only import lets Adonis load the compiled config after development dependencies are omitted.
4. Run `node ace list` from your checkout and check that `deploy:deploy`, `deploy:rollback`, and `deploy:status` are listed.

## Agent skill

Install the [`catapultjs-adonisjs` agent skill](skills/catapultjs-adonisjs/SKILL.md) for guidance on configuring deployments and using the Ace commands.

```sh
npx skills add catapultjs/adonisjs
```

## Configuration

Choose one mode per project and define one or more named hosts.

For supported build settings, shared files and directories, and migration tasks, see the [Catapult AdonisJS recipe guide](https://catapultjs.com/guide/recipes/adonisjs).

```ts
import type { DeployConfig } from '@catapultjs/adonisjs'

export default {
  mode: 'rsync',
  keepReleases: 5,
  hosts: [
    { name: 'web-1', ssh: 'deploy@web-1.example.com', deployPath: '/srv/my-app' },
    { name: 'web-2', ssh: 'deploy@web-2.example.com', deployPath: '/srv/my-app' },
  ],
  store: {
    shared_files: ['.env'],
  },
} satisfies DeployConfig
```

| Mode | Deployment |
| --- | --- |
| `rsync` | Syncs the local source and runs the AdonisJS build on each host. Requires rsync locally and remotely. The default excludes `.git`, `.env`, `.env.*`, and `node_modules`. A custom `rsync_excludes` replaces that list. |
| `git` | Fetches the repository and builds on each host. Set `branch` on each host and optionally set the top-level `repository` to override the local Git origin. Use `branch: { name: 'main', ask: true }` to prompt for that host's branch before deploying, with `main` as the default. |
| `upload` | Builds the AdonisJS app and installs its production dependencies in a build container by default, then transfers the prepared release over SSH. |
| `compose` | Uses the project's Compose manifest and container image. Configure Catapult's Compose options in `store`, such as `container_image`, `compose_files`, and `compose_migrate`. |

For `rsync` and `git`, use a supported Node.js version on the remote hosts. The AdonisJS recipe runs database migrations by default. For an app without Lucid, or when migrations run separately, set `remove: ['ace:migration:run']` in the deployment config. With Compose, configure a migration job with `compose_migrate` if needed.

With `mode: 'upload'`, Catapult defaults to `build.location: 'container'` and builds for the target in a Docker or Podman container. Set `store.build: { location: 'local' }` to build directly on the deploy machine. Its OS and architecture must be compatible with the target when the app has native dependencies. The release runs on the target host with its own Node.js installation. In both cases the compiled server entry point is `current/bin/server.js`.

### Shared files and directories

Add `.env` to `store.shared_files` and place the production file in `<deployPath>/shared/.env`. Catapult links it into each release. For persistent directories such as uploads, add the directory to `store.shared_dirs` and provision it under `<deployPath>/shared/`. Listing it in `store.writable_dirs` lets `deploy:deploy --setup` create it. Custom arrays replace the recipe defaults, so include any default paths you still need.

For example, the AdonisJS recipe uses `storage`, `logs`, and `tmp`. To share `uploads` as well:

```ts
store: {
  shared_files: ['.env'],
  shared_dirs: ['storage', 'logs', 'tmp', 'uploads'],
  writable_dirs: ['storage', 'logs', 'tmp', 'uploads'],
}
```

## Process management

Set `processManager: 'pm2'` or `processManager: 'systemd'` alongside `mode` with `git`, `rsync`, or `upload`. Both restart or reload the application after publication and after a rollback. Use one process manager for the configured hosts. Compose manages its services through its own stack.

- **PM2** must be installed for the SSH user on every target. Include an `ecosystem.config.cjs` at the release root. Use `current/build/bin/server.js` with `git` and `rsync`, or `current/bin/server.js` with `upload`. Catapult reloads the configured processes and saves the process list.
- **systemd** requires the unit files to be installed on the targets before deployment. Set `store.systemd_service` for one unit or `store.systemd_services` for several, for example `['my-app.service', 'my-worker.service']`. Point the units at the app through `current/`. The SSH user needs permission to restart the units. Catapult uses `sudo` unless `store.systemd_use_sudo` is set to `false`.

`node ace deploy:status` includes the PM2 version or each configured systemd unit's state when available.

## Additional recipes

The package exposes `@catapultjs/adonisjs/recipes/caddy` and `@catapultjs/adonisjs/recipes/redis` as optional recipes. Delivery and process management recipes are selected by `mode` and `processManager`. Load optional recipes in `registerTasks` in `start/deploy.ts` so they register after the selected deployment mode:

```ts
import type { RegisterTasks } from '@catapultjs/adonisjs'

export const registerTasks: RegisterTasks = async () => {
  await import('@catapultjs/adonisjs/recipes/caddy')
}
```

## Custom deployment tasks

Export `registerTasks` from the generated `start/deploy.ts` alongside the command loader. Catapult calls it after configuring the mode's recipes and process manager. The callback runs when a deployment command is executed. Its tasks run at their scheduled position in the deployment pipeline. The callback receives the public `@catapultjs/deploy` API, including `task`, `desc`, `before`, `after`, `cd`, `run`, and `local`.

For example, to run an application's existing `search:reindex` command after publication with `git` or `rsync`:

```ts
import type { RegisterTasks } from '@catapultjs/adonisjs'

export const registerTasks: RegisterTasks = ({ task, run, after }) => {
  task('app:reindex', () => {
    run('cd {{current_path}}/build && node ace search:reindex')
  })
  after('deploy:publish', 'app:reindex')
}
```

With `upload`, use `{{current_path}}` as the working directory. To place a task before an existing task, use `before(existingTask, customTask)`.

## Commands

The commands are grouped under `deploy` in Ace. The short aliases are `deploy`, `rollback`, `status`, `list:tasks`, `task`, and `ssh`.

Before a first deployment, verify SSH access and ensure the SSH user can write to `deployPath`. If the app uses a shared `.env`, populate it before running `deploy:deploy --setup`. The command initializes the selected paths and immediately starts deployment.

```sh
node ace deploy:deploy --setup --host web-1 --host web-2
node ace deploy:deploy
node ace deploy:status
node ace deploy:pipeline
node ace deploy:list:tasks
node ace deploy:task ace:list:routes --host web-1
node ace deploy:list:releases --host web-1
node ace deploy:ssh --host web-1
node ace deploy:run --host web-1 'uptime'
node ace deploy:rollback --host web-1
node ace deploy:rollback -i --host web-1
node ace deploy:rollback --host web-1 --release <release>
```

- **Deploy** runs the selected mode's deployment pipeline. Use `--setup` the first time you deploy to a host or path. For Git delivery, `node ace deploy --host web-1 --branch develop` sets the branch for this run and skips the branch prompt. The short form is `-b`.
- **Status** reports the active release, initialization, available runtime versions, revision, health and lock information, and service status. If an SSH check fails, Ace still displays the other selected hosts and exits with an error.
- **Rollback** restores the previous release by default. Use `--interactive` (`-i`) to select a release per host, or `--release` to specify one directly. The interactive list marks the current release and disables it. Database migrations must be managed separately.

- **Setup** initializes the selected deployment directories. Use `node ace deploy:setup --host web-1` to prepare a host and populate its shared environment before deployment.
- **Pipeline and tasks** inspect the configured pipeline or list registered tasks with descriptions. `deploy:task <name>` runs a task against the active release on the selected hosts and uses the configured `verbose` level for Catapult logs. It defaults to debug when `verbose` is omitted.
- **Releases** lists available releases per host and marks the active one.
- **SSH** opens an interactive shell inside one host's deployment directory. Pass `--host` to select it directly. With several hosts and no flag, Ace prompts for a choice.
- **Run** executes a shell command over SSH in the remote session's default directory. The command streams output and stops at the first SSH or remote command failure.

Pass `--json` to `deploy:pipeline`, `deploy:list:tasks`, or `deploy:list:releases` for scriptable output.

With multiple configured hosts, deploy, setup, rollback, status, task, run, and the interactive release listing prompt for hosts when you omit `--host`. A single configured host is selected automatically. For automation, pass `--host` once per target. The JSON release listing targets all configured hosts by default. Catapult processes hosts sequentially. If deployment fails on one host, earlier hosts may already be running the new release.

## Example app

The [example app](./example/adonisjs-app/README.md) uses the slim starter and installs a local archive of this package for deployment testing.
