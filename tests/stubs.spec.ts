import { Application } from '@adonisjs/core/app'
import { test } from '@japa/runner'
import { stubsRoot } from '../configure.ts'

test('renders the deployment loader and its commented task example', async ({ assert }) => {
  const app = new Application(new URL('../example/adonisjs-app/', import.meta.url), {
    environment: 'console',
  })
  await app.init()
  const stubs = await app.stubs.create()
  const stub = await stubs.build('deploy.stub', { source: stubsRoot })
  const { contents, destination } = await stub.prepare({})

  assert.equal(destination, app.startPath('deploy.ts'))
  assert.include(contents, "//   task('app:show-release'")
  assert.include(contents, '//     logger.log(release)')
})
