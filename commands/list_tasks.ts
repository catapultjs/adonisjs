import { flags } from '@adonisjs/core/ace'
import { DeploymentCommand } from './deploy_command.ts'

export default class ListTasks extends DeploymentCommand {
  static commandName = 'deploy:list:tasks'
  static aliases = ['list:tasks']
  static description = 'List pipeline and standalone deployment tasks'

  @flags.boolean({ description: 'Output result as JSON' })
  declare json: boolean

  async run() {
    const catapult = await this.catapult()
    const { pipeline, extra } = await catapult.listTasks()
    if (this.json) {
      this.logger.log(JSON.stringify({ pipeline, extra }, null, 2))
      return
    }

    for (const [section, tasks] of [
      ['Pipeline', pipeline],
      ['Extra tasks', extra],
    ] as const) {
      if (!tasks.length) continue

      this.logger.log(section)
      const table = this.ui.table()
      table.head(['Task', 'Description'])
      for (const { name, description } of tasks) {
        table.row([name, description ?? ''])
      }
      table.render()
    }
  }
}
