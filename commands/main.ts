import { ListLoader } from '@adonisjs/core/ace'
import Deploy from './deploy.ts'
import Rollback from './rollback.ts'
import Status from './status.ts'
import Pipeline from './pipeline.ts'
import ListTasks from './list_tasks.ts'
import Task from './task.ts'
import ListReleases from './list_releases.ts'
import Setup from './setup.ts'
import Ssh from './ssh.ts'
import Run from './run.ts'

const loader = new ListLoader([
  Deploy,
  Rollback,
  Status,
  Pipeline,
  ListTasks,
  Task,
  ListReleases,
  Setup,
  Ssh,
  Run,
])

export const getMetaData = loader.getMetaData.bind(loader)
export const getCommand = loader.getCommand.bind(loader)
