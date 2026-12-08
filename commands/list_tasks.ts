import { DeploymentCommand } from './deploy_command.ts'

export default class ListTasks extends DeploymentCommand {
  static commandName = 'deploy:list:tasks'
  static aliases = ['list:tasks']
  static description = 'List pipeline and standalone deployment tasks'

  async run() {
    const catapult = await this.catapult()
    const { pipeline, extra } = await catapult.listTasks()

    for (const [section, tasks] of [
      ['Pipeline', pipeline],
      ['Standalone tasks', extra],
    ] as const) {
      this.logger.info(section)
      for (const { name, description } of tasks) {
        this.logger.log(description ? `  ${name} - ${description}` : `  ${name}`)
      }
    }
  }
}
