import { DeployCommand } from './deploy_command.ts'

export default class ListReleases extends DeployCommand {
  static commandName = 'deploy:list:releases'
  static description = 'List the releases available on each selected host'

  async run() {
    const catapult = await this.catapult(this.host)
    for (const { name, current, releases } of await catapult.listReleases({ hosts: this.host })) {
      this.logger.info(name)
      if (!releases.length) this.logger.log('  No releases')
      for (const release of releases) {
        this.logger.log(release === current ? `  ${release} (active)` : `  ${release}`)
      }
    }
  }
}
