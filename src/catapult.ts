import * as catapultApi from '@catapultjs/deploy'
import type { DeployConfig, DeployMode, ProcessManager, RegisterTasks } from './types.ts'

const { after, Catapult, isHostSetup, onStatus, remove, set } = catapultApi

const modes = {
  rsync: {
    supportsProcessManager: true,
    async load() {
      await import('@catapultjs/deploy/recipes/rsync')
      await import('@catapultjs/deploy/recipes/adonisjs')
    },
    defaults: { rsync_excludes: ['.git', '.env', '.env.*', 'node_modules'] },
  },
  git: {
    supportsProcessManager: true,
    async load() {
      await import('@catapultjs/deploy/recipes/git')
      await import('@catapultjs/deploy/recipes/adonisjs')
    },
    defaults: {},
  },
  upload: {
    supportsProcessManager: true,
    async load() {
      await import('@catapultjs/deploy/recipes/adonisjs')
    },
    defaults: {},
  },
  compose: {
    supportsProcessManager: false,
    async load() {
      await import('@catapultjs/deploy/recipes/compose')
    },
    defaults: {},
  },
} satisfies Record<
  DeployMode,
  { load(): Promise<void>; defaults: Record<string, unknown>; supportsProcessManager: boolean }
>

const processManagers = {
  async pm2() {
    await import('@catapultjs/deploy/recipes/pm2')
  },
  async systemd() {
    await import('@catapultjs/deploy/recipes/systemd')
    after('deploy:publish', 'systemd:restart')
  },
} satisfies Record<ProcessManager, () => Promise<void>>

export async function createCatapult(
  config: DeployConfig,
  hosts?: string[],
  registerTasks?: RegisterTasks
) {
  const { mode, processManager, store, remove: omittedTasks, ...options } = config
  if (!Object.hasOwn(modes, mode)) {
    throw new Error(`Unknown deployment mode: ${mode}`)
  }
  const selectedMode = modes[mode]
  const settings: Record<string, unknown> = { ...selectedMode.defaults, ...store }
  if (mode === 'upload') {
    const { location = 'container', ...build } = store?.build ?? {}
    if (location !== 'local' && location !== 'container') {
      throw new Error('The upload mode requires build.location to be local or container')
    }
    settings.build = { ...build, location }
  }
  if (processManager !== undefined) {
    if (!selectedMode.supportsProcessManager) {
      throw new Error(
        'Compose manages its own services. Remove processManager from config/deploy.ts'
      )
    }
    if (!Object.hasOwn(processManagers, processManager)) {
      throw new Error(`Unknown process manager: ${processManager}`)
    }
  }
  if (!options.hosts?.length) {
    throw new Error('Configure at least one host in config/deploy.ts')
  }

  const hostNames = new Set(options.hosts.map((host) => host.name))
  if (hostNames.size !== options.hosts.length || [...hostNames].some((name) => !name?.trim())) {
    throw new Error('Deployment hosts must have unique, non-empty names')
  }
  if (hosts && new Set(hosts).size !== hosts.length) {
    throw new Error('Specify each deployment host only once')
  }
  for (const host of hosts ?? []) {
    if (!hostNames.has(host)) {
      throw new Error(`Unknown deployment host: ${host}`)
    }
  }

  await selectedMode.load()
  if (processManager) {
    await processManagers[processManager]()
  }
  for (const [key, value] of Object.entries(settings)) {
    set(key, value)
  }
  for (const omittedTask of omittedTasks ?? []) {
    remove(omittedTask)
  }

  await registerTasks?.(catapultApi)

  onStatus(async (context, host) => ({ initialized: await isHostSetup(context, host) }))

  return new Catapult(options)
}
