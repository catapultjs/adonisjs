type DeploymentCommands = typeof import('@catapultjs/adonisjs/commands')

function resolveDeploymentCommands() {
  try {
    return import.meta.resolve('@catapultjs/adonisjs/commands')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ERR_MODULE_NOT_FOUND') {
      throw error
    }
  }
}

const commandsUrl = resolveDeploymentCommands()
const commands: DeploymentCommands | undefined = commandsUrl ? await import(commandsUrl) : undefined

export async function getMetaData() {
  return commands?.getMetaData() ?? []
}

export async function getCommand(metadata: Parameters<DeploymentCommands['getCommand']>[0]) {
  return commands?.getCommand(metadata) ?? null
}

// Uncomment this example to run a task after Catapult switches the current release.
// import type { RegisterTasks } from '@catapultjs/adonisjs'
//
// export const registerTasks: RegisterTasks = ({ task, run, after }) => {
//   task('app:show-release', () => {
//     run('readlink "{{current_path}}"')
//   })
//   after('deploy:publish', 'app:show-release')
// }
