import type { DeployConfig } from './src/types.ts'

export { configure, stubsRoot } from './configure.ts'
export type {
  DeployConfig,
  DeployMode,
  DeployTasks,
  ProcessManager,
  RegisterTasks,
} from './src/types.ts'

export function defineConfig(config: DeployConfig): DeployConfig {
  return config
}
