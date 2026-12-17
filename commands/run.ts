import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { args } from '@adonisjs/core/ace'
import { resolveSshArgs, sshControlArgs } from '@catapultjs/deploy/utils'
import { DeployCommand } from './deploy_command.ts'

export default class Run extends DeployCommand {
  static commandName = 'deploy:run'
  static description = 'Run a shell command on the selected hosts via SSH'

  @args.string({ description: 'Shell command to run on the remote hosts' })
  declare command: string

  async run() {
    const hosts = await this.selectHosts(this.host)
    if (!hosts) return

    for (const host of hosts) {
      const ssh = spawn('ssh', [...sshControlArgs(host), ...resolveSshArgs(host), this.command], {
        stdio: 'inherit',
      })
      const [exitCode] = await once(ssh, 'exit')
      if (exitCode !== 0) {
        this.exitCode = exitCode ?? 1
        return
      }
    }
  }
}
