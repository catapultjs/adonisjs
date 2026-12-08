import { existsSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { BaseCommand, flags } from '@adonisjs/core/ace'
import { createCatapult } from '../src/catapult.ts'
import type { DeployConfig, RegisterTasks } from '../src/types.ts'

export abstract class DeploymentCommand extends BaseCommand {
  static options = { startApp: true }

  protected deployConfig() {
    const config = this.app.config.get<DeployConfig>('deploy')
    if (!config) {
      throw new Error('Missing config/deploy.ts. Run node ace configure @catapultjs/adonisjs')
    }
    return config
  }

  protected async catapult(hosts?: string[], options?: Pick<DeployConfig, 'verbose'>) {
    const config = { ...this.deployConfig(), ...options }
    const startFile = this.app.startPath('deploy.js')
    let registerTasks: RegisterTasks | undefined
    if (existsSync(startFile) || existsSync(this.app.startPath('deploy.ts'))) {
      const deploy = await import(pathToFileURL(startFile).href)
      registerTasks = deploy.registerTasks
    }

    return createCatapult(config, hosts, registerTasks)
  }
}

export abstract class DeployCommand extends DeploymentCommand {
  @flags.array({ description: 'Select hosts by name. Defaults to all configured hosts' })
  declare host?: string[]
}
