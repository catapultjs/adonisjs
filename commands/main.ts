import { ListLoader } from '@adonisjs/core/ace'
import Deploy from './deploy.ts'
import Rollback from './rollback.ts'
import Status from './status.ts'

const loader = new ListLoader([Deploy, Rollback, Status])

export const getMetaData = loader.getMetaData.bind(loader)
export const getCommand = loader.getCommand.bind(loader)
