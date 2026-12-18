import { once } from 'node:events'
import { Worker } from 'node:worker_threads'
import { test } from '@japa/runner'
import { Verbose } from '@catapultjs/deploy/enums'
import Deploy from '../commands/deploy.ts'
import { getMetaData } from '../commands/main.ts'
import Task from '../commands/task.ts'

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

  test('prompts for branches on selected hosts before setup and deploy', async ({ assert }) => {
    const hosts = [
      { name: 'web-1', branch: { name: 'main', ask: true } },
      { name: 'web-2', branch: 'stable' },
      { name: 'web-3', branch: { name: 'develop', ask: true } },
      { name: 'web-4', branch: { name: 'main', ask: false } },
      { name: 'web-5', branch: { name: 'main', ask: true } },
    ]
    const calls: string[] = []
    const selected = ['web-1', 'web-2', 'web-3', 'web-4']
    const command = Object.create(Deploy.prototype) as Deploy
    Object.defineProperties(command, {
      host: { value: selected },
      setup: { value: true },
      deployConfig: { value: () => ({ hosts }) },
      prompt: {
        value: {
          async ask(message: string, { default: branch }: { default: string }) {
            calls.push(`${message} (${branch})`)
            return `${branch}-next`
          },
        },
      },
      catapult: {
        value: (names: string[], config: { hosts: typeof hosts }) => {
          assert.deepEqual(names, selected)
          assert.deepEqual(
            config.hosts.map(({ branch }) => branch),
            [
              'main-next',
              'stable',
              'develop-next',
              { name: 'main', ask: false },
              { name: 'main', ask: true },
            ]
          )
          return {
            setup: (options: { hosts: string[] }) => {
              assert.deepEqual(options.hosts, selected)
              calls.push('setup')
            },
            deploy: (options: { hosts: string[] }) => {
              assert.deepEqual(options.hosts, selected)
              calls.push('deploy')
            },
          }
        },
      },
    })

    await command.run()

    assert.deepEqual(calls, [
      'Branch to deploy for web-1 (main)',
      'Branch to deploy for web-3 (develop)',
      'setup',
      'deploy',
    ])
    assert.deepEqual(hosts[0].branch, { name: 'main', ask: true })
  })

  test('uses the branch override without prompting', async ({ assert }) => {
    const hosts = [
      { name: 'web-1', branch: { name: 'main', ask: true } },
      { name: 'web-2', branch: 'stable' },
      { name: 'web-3', branch: 'main' },
    ]
    const command = Object.create(Deploy.prototype) as Deploy
    Object.defineProperties(command, {
      branch: { value: 'hotfix' },
      host: { value: ['web-1', 'web-2'] },
      deployConfig: { value: () => ({ hosts }) },
      catapult: {
        value: (_names: string[], config: { hosts: typeof hosts }) => ({
          deploy: ({ hosts: selected }: { hosts: string[] }) => {
            assert.deepEqual(selected, ['web-1', 'web-2'])
            assert.deepEqual(
              config.hosts.map(({ branch }) => branch),
              ['hotfix', 'hotfix', 'main']
            )
          },
        }),
      },
    })

    await command.run()
  })

  test('uses the configured task verbosity and defaults to debug')
    .with([Verbose.SILENT, Verbose.NORMAL, undefined])
    .run(async ({ assert }, verbose) => {
      const command = Object.create(Task.prototype) as Task
      Object.defineProperties(command, {
        taskName: { value: 'deploy:healthcheck' },
        selectHostNames: { value: () => ['web-1'] },
        deployConfig: { value: () => ({ verbose }) },
        catapult: {
          value: (hosts: string[], options: { verbose: number }) => {
            assert.deepEqual(hosts, ['web-1'])
            assert.equal(options.verbose, verbose ?? Verbose.DEBUG)
            return { task: () => [] }
          },
        },
      })

      await command.run()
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
