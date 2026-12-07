import { parentPort, workerData } from 'node:worker_threads'
import { get } from '@catapultjs/deploy'
import { createCatapult } from '../../src/catapult.ts'
import type { DeployConfig } from '../../src/types.ts'

const config = workerData as DeployConfig
const catapult = await createCatapult({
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
})

parentPort!.postMessage({
  pipeline: await catapult.pipeline(),
  build: get('build', {}),
  excludes: get('rsync_excludes', []),
})
