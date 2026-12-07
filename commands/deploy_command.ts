import { BaseCommand, flags } from '@adonisjs/core/ace'
import { createCatapult } from '../src/catapult.ts'
import type { DeployConfig } from '../src/types.ts'

export abstract class DeployCommand extends BaseCommand {
  static options = { startApp: true }

  @flags.array({ description: 'Select hosts by name. Defaults to all configured hosts' })
  declare host?: string[]

  protected async catapult() {
    const config = this.app.config.get<DeployConfig>('deploy')
    if (!config) {
      throw new Error('Missing config/deploy.ts. Run node ace configure @catapultjs/adonisjs')
    }
    return createCatapult(config, this.host)
  }
}
