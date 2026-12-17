import { DeployCommand } from './deploy_command.ts'

export default class Status extends DeployCommand {
  static commandName = 'deploy:status'
  static aliases = ['status']
  static description = 'Show deployment status for the selected hosts'

  async run() {
    const hosts = await this.selectHostNames()
    if (!hosts) return
    const catapult = await this.catapult(hosts)
    const statuses = await catapult.status({ hosts })

    for (const status of statuses) {
      const { name, error, release, initialized, health, lock, node, packageManager, revision } =
        status
      if (error !== undefined) {
        this.logger.error(`${name} - ${error}`)
        this.exitCode = 1
        continue
      }

      const fields = [
        initialized ? 'initialized' : 'uninitialized',
        release ? `release ${release}` : 'no active release',
      ]
      if (health) fields.push(`health ${health}`)
      if (lock) fields.push(`lock ${lock}`)
      this.logger.info(`${name} - ${fields.join(', ')}`)

      if (node) this.logger.log(`  Node.js ${node}`)
      if (packageManager?.version) {
        this.logger.log(`  ${packageManager.name} ${packageManager.version}`)
      }
      if (release && revision?.release === release) {
        const { branch, commit, date } = revision
        if (typeof branch === 'string' && branch !== 'unknown') {
          this.logger.log(`  Branch ${branch}`)
        }
        if (typeof commit === 'string' && commit !== 'unknown') {
          this.logger.log(`  Commit ${commit}`)
        }
        if (typeof date === 'string') this.logger.log(`  Deployed at ${date}`)
      }
      for (const [key, value] of Object.entries(status)) {
        if (key === 'pm2' || key === 'compose' || /^(compose|systemd):/.test(key)) {
          this.logger.log(`  ${key} ${value}`)
        }
      }
    }
  }
}
