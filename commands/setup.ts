import { DeployCommand } from './deploy_command.ts'

export default class Setup extends DeployCommand {
  static commandName = 'deploy:setup'
  static description = 'Initialize the selected deployment hosts'

  async run() {
    const catapult = await this.catapult(this.host)
    await catapult.setup({ hosts: this.host })
  }
}
