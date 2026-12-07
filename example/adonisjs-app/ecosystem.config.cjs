const { resolve } = require('node:path')

module.exports = {
  apps: [
    {
      name: 'adonisjs-app',
      cwd: resolve(__dirname, '../../current/build'),
      // With mode: 'upload', build/ is uploaded as the root of the release.
      // Replace the cwd above with the following line for a local or container build:
      // cwd: resolve(__dirname, '../../current'),
      script: 'bin/server.js',
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
}
