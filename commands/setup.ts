import { DeployCommand } from './deploy_command.ts'

export default class Setup extends DeployCommand {
  static commandName = 'deploy:setup'
  static description = 'Initialize the selected deployment hosts'

  async run() {
    const hosts = await this.selectHostNames()
    if (!hosts) return

    const catapult = await this.catapult(hosts)
    await catapult.setup({ hosts })
  }
}
