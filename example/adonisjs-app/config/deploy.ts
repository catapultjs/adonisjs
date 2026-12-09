import type { DeployConfig } from '@catapultjs/adonisjs'

export default {
  // mode: 'rsync',
  mode: 'compose',
  hosts: [
    {
      name: 'adonis-deploy',
      ssh: 'deploy@192.168.1.193',
      deployPath: '/home/deploy/adonis-deploy',
    },
  ],
  // remove: ['ace:migration:run'],
  store: {
    // rsync_excludes: ['.git', '.env', '.env.*', 'node_modules', 'build'],
    compose_files: ['compose.yml'],
    shared_files: ['.env'],
  },
} satisfies DeployConfig
