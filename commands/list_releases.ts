import { flags } from '@adonisjs/core/ace'
import { DeployCommand } from './deploy_command.ts'

export default class ListReleases extends DeployCommand {
  static commandName = 'deploy:list:releases'
  static description = 'List the releases available on each selected host'

  @flags.boolean({ description: 'Output result as JSON' })
  declare json: boolean

  async run() {
    const selected = this.json ? this.host : await this.selectHostNames()
    if (!this.json && !selected) return

    const catapult = await this.catapult(selected)
    const hosts = await catapult.listReleases({ hosts: selected })
    if (this.json) {
      this.logger.log(JSON.stringify({ hosts }, null, 2))
      return
    }

    for (const { name, current, releases } of hosts) {
      const table = this.ui.table()
      table.head(['', 'Release', 'Host'])
      if (!releases.length) table.row(['', 'no releases', name])
      for (const release of releases) {
        table.row([release === current ? '*' : '', release, name])
      }
      table.render()
    }
  }
}
