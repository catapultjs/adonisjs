# AdonisJS deployment configuration

This reference covers the package's `DeployConfig` and the built-in recipes in `@catapultjs/deploy` 0.19.0. Use a TypeScript default export with a type-only `DeployConfig` import. When the app resolves a different Catapult version, check the installed types and recipe defaults.

## Top-level fields

| Field | Type | Default or behavior |
| --- | --- | --- |
| `mode` | `'rsync'`, `'git'`, `'upload'`, or `'compose'` | Required. Selects the delivery and build pipeline for all hosts. The generated stub selects `rsync`. |
| `hosts` | `Host[]` | Required, with at least one uniquely named host. |
| `processManager` | `'pm2'` or `'systemd'` | Optional in native modes. Omit for Compose. |
| `store` | Object | Recipe settings listed below. Applied after the mode and process manager recipes load. |
| `remove` | `TaskName[]` | No removals by default. Removes tasks from the pipeline before `registerTasks`. Use `['ace:migration:run']` when native migrations run separately or the app has no Lucid. |
| `keepReleases` | `number` | `5`. Number of releases retained by cleanup. |
| `repository` | `string` | Git origin by default. Overrides the repository URL used by Git delivery. |
| `packageManager` | `'npm'`, `'pnpm'`, `'yarn'`, or `'bun'` | Detected from the project when omitted. |
| `hooks` | `Hooks` | Optional async deployment lifecycle callbacks. |
| `verbose` | `0`, `1`, `2`, or `3` | Levels are silent, normal, trace, and debug. Defaults to `2`, or `3` for `deploy:task`. |

Use `start/deploy.ts` and its `registerTasks` callback for recipe imports, custom tasks, ordering with `before` and `after`, or replacing the pipeline with `pipeline`. The standalone Catapult JSON config fields for these operations are outside the Ace config API.

### Host fields

| Field | Type | Default or behavior |
| --- | --- | --- |
| `name` | `string` | Required, non-empty and unique. Used by `--host`. |
| `ssh` | `string` or `{ user: string; host: string; port?: number; identityFile?: string }` | Required. A string identifies an SSH target such as `deploy@example.com` or an SSH config alias. Use the object for an explicit port or identity path. |
| `deployPath` | `string` | Required. Absolute path on the remote host. |
| `branch` | `string` or `{ name: string; ask: boolean }` | Required for Git delivery. With `ask: true`, Ace prompts for the branch on each selected host and defaults to `name`. Pass `--branch <name>` (`-b`) to deploy the same branch to all selected hosts and skip these prompts for that run. |
| `healthcheck` | `{ url?: string; retries?: number; delayMs?: number }` | HTTP check after publication when a URL is configured. `retries` counts total attempts and defaults to `1`. `delayMs` defaults to `3000`. |
| `bin` | `Record<string, string>` | Per-host executable overrides for tasks that resolve commands through Catapult, for example `{ node: '/opt/node/bin/node' }`. |
| `multiplexing` | `boolean` | Controls SSH connection reuse. Catapult detects the default when omitted. |

### Lifecycle callbacks

Each callback returns `Promise<void>`. The context type has optional `host`, `hosts`, and `error` fields.

| Callback | Context passed | When |
| --- | --- | --- |
| `beforeDeploy` | `{ hosts }` | Before deploying to the selected hosts. |
| `beforeHostDeploy` | `{ host }` | Before running that host's pipeline. |
| `afterHostDeploy` | `{ host }` | When that host's pipeline finishes, including on failure. |
| `afterFailure` | `{ hosts, error }` | When deployment of the selected hosts fails. |
| `afterDeploy` | `{ hosts }` | After all selected hosts deploy successfully. |

## Shared paths

Paths are relative. Set these keys under `store`. Custom arrays replace the entire corresponding default.

| Key | Type | Native default | Compose default | Purpose |
| --- | --- | --- | --- | --- |
| `shared_files` | `string[]` | `['.env']` | `[]` | Links files from `<deployPath>/shared/` into the release. Provision their production contents before deploying. |
| `shared_dirs` | `string[]` | `['storage', 'logs', 'tmp']` | `[]` | Links persistent directories into releases. Compose can also use named volumes for persistence. |
| `writable_dirs` | `string[]` | `['storage', 'logs', 'tmp']` | `[]` | Creates directories under `shared/` during setup. |

## Native modes

| Store key | Type | Modes and behavior |
| --- | --- | --- |
| `adonisjs_path` | `string` | All native modes. App subdirectory in a monorepo. Defaults to the project root. With remote builds, the server path is `current/<adonisjs_path>/build/bin/server.js`. |
| `build.location` | `'remote'`, `'local'`, or `'container'` | Git and rsync use `'remote'`. Upload defaults to `'container'` and accepts `'local'`. |
| `build.env` | `Record<string, string>` | All native modes. Extra environment variables for dependency installation and building. Defaults to an empty object. |
| `build.image` | `string` | Upload with a container build. Overrides the build image, which defaults to `node:<target Node major>-bookworm`. |
| `build.engine` | `'docker'` or `'podman'` | Upload with a container build. Picks the local container engine. Detected by default. |
| `rsync_source_path` | `string` | Rsync only. Local directory to sync. Falls back to `source_path` and then `./`. |
| `rsync_excludes` | `string[]` | Rsync only. Defaults to `['.git', '.env', '.env.*', 'node_modules']`. Retain the patterns you still need when overriding this array. |
| `source_path` | `string` | Rsync fallback or custom upload directory for a local build. Upload defaults to `./build/.` or `<adonisjs_path>/build/.`. Container builds deliver their generated artifact. |

Git delivery uses `hosts[].branch` and `repository` and has no Git-specific store keys.

### Process manager settings

PM2 reads `ecosystem.config.cjs` at the release root and exposes no PM2-specific store keys. Set executable overrides through `hosts[].bin` where needed. For systemd, point the units at the app through `current/`.

| Store key | Type | Default or behavior |
| --- | --- | --- |
| `systemd_service` | `string` | `'app'`. Single unit name. |
| `systemd_services` | `string[]` | List of units. Takes precedence over `systemd_service`. |
| `systemd_use_sudo` | `boolean` | `true`. Prefixes privileged commands with sudo. |
| `systemd_unit_files` | `string[]` | `[]`. Local `.service` paths with unique basenames for the manual `systemd:install` task. |
| `systemd_logs_lines` | `number` | `100`. Number of lines for `systemd:logs`. |

## Compose mode

Set these options under `store`. Compose owns the deployment pipeline and manages its services directly.

| Store key | Type | Default or behavior |
| --- | --- | --- |
| `container_engine` | `'docker'` or `'podman'` | Target engine. Detection prefers Podman. |
| `container_build_engine` | `'docker'` or `'podman'` | Local build engine. Prefers the target engine when available locally. |
| `container_project` | `string` | Derived from the package name by default. Stable Compose project name for resources such as volumes and networks. |
| `container_image` | `string` | Defaults to the project name. Release image repository name without registry or tag. |
| `container_build` | Object | Defaults to `{}`. See the build fields below. |
| `container_source` | `string` | Optional existing image reference to pull on the target in place of building. |
| `container_compression` | `'gzip'`, `'zstd'`, or `'none'` | `'gzip'`. Compression for SSH image transfer. |
| `container_transfer` | `'ssh'` or `'registry'` | `'ssh'`. Registry mode pushes the local build and pulls it by digest on the targets. |
| `container_registry` | `{ repository: string; auth?: { username_env: string; password_env: string } }` | Required for registry transfer. Provide a repository without a tag or digest. The optional auth fields name local environment variables holding credentials. |
| `container_keep_local` | `number` | `2`. Local release images retained. Use an integer of at least one. |
| `compose_files` | `string[]` | Ordered manifest paths relative to the project. Defaults to the first existing file among `compose.yaml`, `compose.yml`, `docker-compose.yaml`, and `docker-compose.yml`. |
| `compose_upload` | `string[]` | `[]`. Additional relative files or directories to upload. |
| `compose_profiles` | `string[]` | `[]`. Profiles to activate. |
| `compose_services` | `string[]` | All enabled services by default. Selects services to start and check. |
| `compose_image_services` | `string[]` | Auto-detected by default. Selects services whose image is pinned to the release. |
| `compose_migrate` | `{ service: string; command: string[] }` | Optional one-off migration command before publication. |
| `compose_remove_orphans` | `boolean` | `false`. Adds `--remove-orphans` to startup and rollback when enabled. |
| `compose_wait_timeout` | `number` | `60`. Positive readiness timeout in seconds. |
| `compose_logs_lines` | `number` | `100`. Number of lines for `compose:logs`. |

### Compose build fields

All fields in `container_build` are optional.

| Field | Type | Behavior |
| --- | --- | --- |
| `location` | `'local'` or `'remote'` | Defaults to `'local'`. Remote builds sync the context with rsync and build on each host. Use local builds for registry transfer or explicit platform selection. |
| `file` | `string` | Path to the build definition. |
| `context` | `string` | Build context directory. |
| `target` | `string` | Named stage to build. |
| `args` | `Record<string, string>` | Build-time arguments. Use this for non-secret values. |
| `platform` | `string` | Explicit platform for a local build, for example `linux/amd64`. |

## Additional recipes

The store accepts additional keys through `Record<string, unknown>`. Their behavior comes from the recipe or task that reads them. For the optional `@catapultjs/adonisjs/recipes/caddy` and `@catapultjs/adonisjs/recipes/redis` exports, consult the recipe reference bundled with the resolved `@catapultjs/deploy` dependency, under `skills/catapultjs/references/recipes.md`.
