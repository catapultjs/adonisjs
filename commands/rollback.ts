import { flags } from '@adonisjs/core/ace'
import { DeployCommand } from './deploy_command.ts'

export default class Rollback extends DeployCommand {
  static commandName = 'deploy:rollback'
  static aliases = ['rollback']
  static description = 'Roll back the application to a previous release'

  @flags.string({ description: 'Release to restore. Defaults to the previous release' })
  declare release?: string

  @flags.boolean({ alias: 'i', description: 'Interactively select the target release' })
  declare interactive: boolean

  async run() {
    if (this.interactive && this.release !== undefined) {
      throw new Error('Use either --interactive or --release')
    }

    const selectedHosts = await this.selectHostNames()
    if (!selectedHosts) return

    const catapult = await this.catapult(selectedHosts)
    if (!this.interactive) {
      await catapult.rollback({ hosts: selectedHosts, release: this.release })
      return
    }

    const hosts = await catapult.listReleases({ hosts: selectedHosts })
    for (const { name, current, releases } of hosts) {
      if (!releases.some((release) => release !== current)) {
        throw new Error(`[${name}] No alternative release available`)
      }
    }

    const targets = []
    for (const { name, current, releases } of hosts) {
      const release = await this.prompt.choice(
        `[${name}] Select a release to roll back to`,
        releases.map((id) => ({
          name: id,
          message: id === current ? `${id} (current)` : id,
          disabled: id === current,
        }))
      )
      targets.push({ hosts: [name], release })
    }

    for (const target of targets) {
      await catapult.rollback(target)
    }
  }
}
