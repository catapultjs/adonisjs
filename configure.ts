import type Configure from '@adonisjs/core/commands/configure'
import { fileURLToPath } from 'node:url'

export const stubsRoot = fileURLToPath(new URL('./stubs/', import.meta.url))

export async function configure(command: Configure) {
  const codemods = await command.createCodemods()
  await codemods.makeUsingStub(stubsRoot, 'config/deploy.stub', {})
  await codemods.makeUsingStub(stubsRoot, 'deploy_commands.stub', {})
  await codemods.updateRcFile((rcFile) => rcFile.addCommand('./start/deploy_commands.js'))
}
