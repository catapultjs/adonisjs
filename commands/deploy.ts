import { flags } from '@adonisjs/core/ace'
import { DeployCommand } from './deploy_command.ts'

export default class Deploy extends DeployCommand {
  static commandName = 'deploy:deploy'
  static aliases = ['deploy']
  static description = 'Deploy the application to the selected hosts'

  @flags.boolean({ description: 'Initialize the selected hosts before deploying' })
  declare setup: boolean

  async run() {
    const hosts = await this.selectHostNames()
    if (!hosts) return

    const catapult = await this.catapult(hosts)
    const options = { hosts }

    if (this.setup) {
      await catapult.setup(options)
    }
    await catapult.deploy(options)
  }
}
