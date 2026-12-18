import { flags } from '@adonisjs/core/ace'
import { DeployCommand } from './deploy_command.ts'

export default class Deploy extends DeployCommand {
  static commandName = 'deploy:deploy'
  static aliases = ['deploy']
  static description = 'Deploy the application to the selected hosts'

  @flags.boolean({ description: 'Initialize the selected hosts before deploying' })
  declare setup: boolean

  @flags.string({ alias: 'b', description: 'Override the branch to deploy' })
  declare branch?: string

  async run() {
    const selected = await this.selectHosts(this.host)
    if (!selected) return

    const branches = new Map<string, string>()
    for (const { name, branch } of selected) {
      if (this.branch !== undefined) {
        branches.set(name, this.branch)
      } else if (typeof branch === 'object' && branch.ask) {
        const answer = await this.prompt.ask(`Branch to deploy for ${name}`, {
          default: branch.name,
        })
        branches.set(name, answer)
      }
    }

    const hosts = selected.map(({ name }) => name)
    const configHosts = this.deployConfig().hosts.map((host) => {
      const branch = branches.get(host.name)
      return branch === undefined ? host : { ...host, branch }
    })
    const catapult = await this.catapult(hosts, { hosts: configHosts })
    const options = { hosts }

    if (this.setup) {
      await catapult.setup(options)
    }
    await catapult.deploy(options)
  }
}
