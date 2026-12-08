import type { Config, TaskName } from '@catapultjs/deploy'

export type DeployTasks = typeof import('@catapultjs/deploy')

export type RegisterTasks = (api: DeployTasks) => void | Promise<void>

export type ProcessManager = 'pm2' | 'systemd'

type NativeStore<Location extends 'remote' | 'local' | 'container' = 'remote'> = {
  build?: {
    location?: Location
    env?: Record<string, string>
  } & (Location extends 'remote' ? unknown : { image?: string; engine?: 'docker' | 'podman' })
  adonisjs_path?: string
  systemd_service?: string
  systemd_services?: string[]
  systemd_use_sudo?: boolean
}

type ModeStores = {
  rsync: NativeStore & { rsync_source_path?: string; rsync_excludes?: string[] }
  git: NativeStore
  upload: NativeStore<'local' | 'container'>
  compose: {
    container_engine?: 'docker' | 'podman'
    container_image?: string
    compose_files?: string[]
    compose_migrate?: { service: string; command: string[] }
  }
}

export type DeployMode = keyof ModeStores

export type DeployConfig = Config &
  {
    [Mode in DeployMode]: {
      mode: Mode
      processManager?: Mode extends 'compose' ? never : ProcessManager
      store?: ModeStores[Mode] & Record<string, unknown>
      remove?: TaskName[]
    }
  }[DeployMode]
