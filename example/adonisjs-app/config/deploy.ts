
import { defineConfig } from '@catapultjs/adonisjs'

export default defineConfig({
  mode: 'rsync',
  hosts: [
    {
      name: 'adonis-deploy',
      ssh: 'deploy@192.168.1.193',
      deployPath: '/home/deploy/adonis-deploy',
    },
  ],
  remove: ['ace:migration:run'],
  store: {
    rsync_excludes: ['.git', '.env', '.env.*', 'node_modules', 'build'],
    shared_files: ['.env'],
  },
})
