import assert from 'node:assert/strict'
import { parentPort, workerData } from 'node:worker_threads'
import { get } from '@catapultjs/deploy'
import { createCatapult } from '../../src/catapult.ts'
import type { DeployConfig, RegisterTasks } from '../../src/types.ts'

const { customTask, ...config } = workerData as DeployConfig & { customTask?: boolean }
const registerTasks: RegisterTasks = ({ task, after, cd, local, run }) => {
  for (const helper of [cd, local, run]) {
    assert.equal(typeof helper, 'function')
  }
  task('app:test-task', () => {})
  after('deploy:publish', 'app:test-task')
}
const catapult = await createCatapult(
  {
    ...config,
    hosts: [
      {
        name: 'web',
        ssh: 'deploy@example.com',
        deployPath: '/srv/app',
        branch: 'main',
        healthcheck: { url: 'https://example.com/health' },
      },
    ],
    remove: config.mode === 'rsync' ? ['ace:migration:run'] : [],
  },
  undefined,
  customTask ? registerTasks : undefined
)

parentPort!.postMessage({
  pipeline: await catapult.pipeline(),
  build: get('build', {}),
  excludes: get('rsync_excludes', []),
})
