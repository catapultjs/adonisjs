import { flags } from '@adonisjs/core/ace'
import { DeploymentCommand } from './deploy_command.ts'

export default class Pipeline extends DeploymentCommand {
  static commandName = 'deploy:pipeline'
  static description = 'Show the tasks in the deployment pipeline in execution order'

  @flags.boolean({ description: 'Output result as JSON' })
  declare json: boolean

  async run() {
    const catapult = await this.catapult()
    const pipeline = await catapult.pipeline()
    if (this.json) {
      this.logger.log(JSON.stringify({ pipeline }, null, 2))
      return
    }

    const table = this.ui.table()
    table.head(['#', 'Task'])
    pipeline.forEach((name, index) => table.row([String(index + 1), name]))
    table.render()
  }
}
