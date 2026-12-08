import { DeploymentCommand } from './deploy_command.ts'

export default class Pipeline extends DeploymentCommand {
  static commandName = 'deploy:pipeline'
  static description = 'Show the tasks in the deployment pipeline in execution order'

  async run() {
    const catapult = await this.catapult()
    for (const task of await catapult.pipeline()) {
      this.logger.log(task)
    }
  }
}
