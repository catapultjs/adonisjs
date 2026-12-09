import { once } from 'node:events'
import { Worker } from 'node:worker_threads'
import { test } from '@japa/runner'
import { getMetaData } from '../commands/main.ts'

test.group('Deployment commands', () => {
  test('registers the deployment command group and aliases', async ({ assert }) => {
    const commands = await getMetaData()

    assert.deepEqual(
      Object.fromEntries(commands.map(({ commandName, aliases }) => [commandName, aliases])),
      {
        'deploy:deploy': ['deploy'],
        'deploy:run': [],
        'deploy:rollback': ['rollback'],
        'deploy:status': ['status'],
        'deploy:pipeline': [],
        'deploy:list:tasks': ['list:tasks'],
        'deploy:task': ['task'],
        'deploy:list:releases': [],
        'deploy:setup': [],
        'deploy:ssh': ['ssh'],
      }
    )
  })
})

test.group('Deployment modes', () => {
  test('load the corresponding Catapult pipeline')
    .with(['rsync', 'git', 'compose'] as const)
    .run(async ({ assert }, mode) => {
      // Catapult registers recipes globally, so exercise each mode in its own worker.
      const worker = new Worker(new URL('./fixtures/pipeline.ts', import.meta.url), {
        execArgv: ['--import=@poppinss/ts-exec'],
        workerData: { mode },
      })
      const [{ pipeline, excludes }] = await once(worker, 'message')

      if (mode === 'compose') {
        assert.include(pipeline, 'compose:up')
        assert.notInclude(pipeline, 'adonisjs:prepare')
        assert.notInclude(pipeline, 'deploy:update_code')
        return
      }

      assert.include(pipeline, 'adonisjs:prepare')
      assert.include(pipeline, 'deploy:update_code')
      assert.notInclude(pipeline, 'compose:up')
      if (mode === 'git') {
        assert.include(pipeline, 'git:update')
        assert.include(pipeline, 'ace:migration:run')
      } else {
        assert.notInclude(pipeline, 'git:update')
        assert.notInclude(pipeline, 'ace:migration:run')
        assert.includeMembers(excludes, ['.git', '.env', '.env.*', 'node_modules'])
      }
    })
})

test.group('Prepared AdonisJS releases', () => {
  test('uses the AdonisJS upload pipeline for local and container builds')
    .with([
      { location: 'container', store: undefined },
      { location: 'container', store: { build: { env: { EXAMPLE: '1' } } } },
      { location: 'local', store: { build: { location: 'local' } } },
    ] as const)
    .run(async ({ assert }, { location, store }) => {
      const worker = new Worker(new URL('./fixtures/pipeline.ts', import.meta.url), {
        execArgv: ['--import=@poppinss/ts-exec'],
        workerData: {
          mode: 'upload',
          processManager: 'pm2',
          store,
        },
      })
      const [{ pipeline, build, excludes }] = await once(worker, 'message')

      assert.equal(build.location, location)
      assert.isEmpty(excludes)
      assert.notInclude(pipeline, 'git:update')
      assert.notInclude(pipeline, 'compose:up')
      assert.include(pipeline, 'pm2:startOrReload')
      const upload = pipeline.indexOf('deploy:update_code')
      assert.isAbove(upload, pipeline.indexOf('adonisjs:prepare'))
      if (location === 'container') {
        assert.isAbove(upload, pipeline.indexOf('deploy:build'))
        assert.notInclude(pipeline, 'deploy:install')
      }
      assert.deepEqual(build, { ...store?.build, location })
    })
})

test.group('Process managers', () => {
  test('run after publication and before the healthcheck')
    .with(['pm2', 'systemd'] as const)
    .run(async ({ assert }, processManager) => {
      const worker = new Worker(new URL('./fixtures/pipeline.ts', import.meta.url), {
        execArgv: ['--import=@poppinss/ts-exec'],
        workerData: { mode: 'git', processManager },
      })
      const [{ pipeline }] = await once(worker, 'message')
      const publish = pipeline.indexOf('deploy:publish')
      const tasks =
        processManager === 'pm2' ? ['pm2:startOrReload', 'pm2:save'] : ['systemd:restart']

      assert.deepEqual(pipeline.slice(publish + 1, publish + 1 + tasks.length), tasks)
      assert.isAbove(pipeline.indexOf('deploy:healthcheck'), publish + tasks.length)
    })
})

test('registers custom tasks after the deployment recipe', async ({ assert }) => {
  const worker = new Worker(new URL('./fixtures/pipeline.ts', import.meta.url), {
    execArgv: ['--import=@poppinss/ts-exec'],
    workerData: { mode: 'rsync', customTask: true },
  })
  const [{ pipeline }] = await once(worker, 'message')

  assert.equal(pipeline[pipeline.indexOf('deploy:publish') + 1], 'app:test-task')
})
