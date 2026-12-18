import { existsSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { BaseCommand, flags } from '@adonisjs/core/ace'
import { createCatapult } from '../src/catapult.ts'
import type { DeployConfig, RegisterTasks } from '../src/types.ts'

export abstract class DeploymentCommand extends BaseCommand {
  static options = { startApp: true }

  protected deployConfig() {
    const config = this.app.config.get<DeployConfig>('deploy')
    if (!config) {
      throw new Error('Missing config/deploy.ts. Run node ace configure @catapultjs/adonisjs')
    }
    return config
  }

  protected async selectHosts(requestedHosts?: string[]) {
    const { hosts } = this.deployConfig()
    if (!hosts.length) throw new Error('Configure at least one host in config/deploy.ts')

    if (requestedHosts?.length) {
      if (new Set(requestedHosts).size !== requestedHosts.length) {
        throw new Error('Specify each deployment host only once')
      }
      for (const name of requestedHosts) {
        if (!hosts.some((host) => host.name === name)) {
          throw new Error(`Unknown deployment host: ${name}`)
        }
      }
      return hosts.filter(({ name }) => requestedHosts.includes(name))
    }

    if (hosts.length === 1) return hosts

    const selected = await this.prompt.multiple(
      'Select hosts',
      hosts.map(({ name }) => ({ name, message: name }))
    )
    if (!selected?.length) {
      this.logger.error('No host selected')
      this.exitCode = 1
      return
    }

    return hosts.filter(({ name }) => selected.includes(name))
  }

  protected async catapult(
    hosts?: string[],
    options?: Partial<Pick<DeployConfig, 'verbose' | 'hosts'>>
  ) {
    const config = { ...this.deployConfig(), ...options }
    const startFile = this.app.startPath('deploy.js')
    let registerTasks: RegisterTasks | undefined
    if (existsSync(startFile) || existsSync(this.app.startPath('deploy.ts'))) {
      const deploy = await import(pathToFileURL(startFile).href)
      registerTasks = deploy.registerTasks
    }

    return createCatapult(config, hosts, registerTasks)
  }
}

export abstract class DeployCommand extends DeploymentCommand {
  @flags.array({ description: 'Select hosts by name. Prompts when multiple hosts are configured' })
  declare host?: string[]

  protected async selectHostNames() {
    const hosts = await this.selectHosts(this.host)
    return hosts?.map(({ name }) => name)
  }
}
