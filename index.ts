import type { DeployConfig } from './src/types.ts'

export { configure, stubsRoot } from './configure.ts'
export type { DeployConfig, DeployMode, ProcessManager } from './src/types.ts'

export function defineConfig(config: DeployConfig): DeployConfig {
  return config
}
