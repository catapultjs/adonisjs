import { args } from '@adonisjs/core/ace'
import { Verbose } from '@catapultjs/deploy/enums'
import { DeployCommand } from './deploy_command.ts'

export default class Task extends DeployCommand {
  static commandName = 'deploy:task'
  static aliases = ['task']
  static description = 'Run one Catapult task against the active release'

  @args.string({ description: 'Name of the task to run' })
  declare taskName: string

  async run() {
    const hosts = await this.selectHostNames()
    if (!hosts) return

    const verbose = this.deployConfig().verbose ?? Verbose.DEBUG
    const catapult = await this.catapult(hosts, { verbose })
    for (const { host, output } of await catapult.task(this.taskName, { hosts })) {
      this.logger.success(`${host} - ${this.taskName}`)
      if (output) this.logger.log(output)
    }
  }
}
