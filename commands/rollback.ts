import { flags } from '@adonisjs/core/ace'
import { DeployCommand } from './deploy_command.ts'

export default class Rollback extends DeployCommand {
  static commandName = 'deploy:rollback'
  static aliases = ['rollback']
  static description = 'Roll back the application to a previous release'

  @flags.string({ description: 'Release to restore. Defaults to the previous release' })
  declare release?: string

  async run() {
    const catapult = await this.catapult(this.host)
    await catapult.rollback({ hosts: this.host, release: this.release })
  }
}
