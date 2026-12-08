import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { flags } from '@adonisjs/core/ace'
import { q, resolveSshArgs, sshControlArgs } from '@catapultjs/deploy/utils'
import { DeploymentCommand } from './deploy_command.ts'

export default class Ssh extends DeploymentCommand {
  static commandName = 'deploy:ssh'
  static aliases = ['ssh']
  static description = 'Open an interactive SSH shell in a host deployment directory'

  @flags.string({ description: 'Select a host by name' })
  declare host?: string

  async run() {
    const { hosts } = this.deployConfig()
    if (!hosts.length) throw new Error('Configure at least one host in config/deploy.ts')

    const selectedName =
      this.host ??
      (hosts.length === 1
        ? hosts[0].name
        : await this.prompt.choice(
            'Select a host',
            hosts.map(({ name }) => ({ name, message: name }))
          ))
    const host = hosts.find((candidate) => candidate.name === selectedName)
    if (!host) throw new Error(`Unknown deployment host: ${selectedName}`)

    const ssh = spawn(
      'ssh',
      [
        '-t',
        ...sshControlArgs(host),
        ...resolveSshArgs(host),
        `cd ${q(host.deployPath)} && exec "$SHELL"`,
      ],
      { stdio: 'inherit' }
    )
    const [exitCode] = await once(ssh, 'exit')
    this.exitCode = exitCode ?? 1
  }
}
