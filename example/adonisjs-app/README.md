# Adonis Deploy example

Application créée à partir de `batosai/adonisjs-slim-starter-kit` avec `--skip-migrations`.

## Installer ou rafraîchir le package local

Depuis la racine du dépôt `catapultjs/adonisjs` :

```sh
npm run build
mkdir -p example/adonisjs-app/vendor
archive="$(npm pack --silent --pack-destination example/adonisjs-app/vendor)"
mv "example/adonisjs-app/vendor/$archive" example/adonisjs-app/vendor/catapultjs-adonisjs.tgz
cd example/adonisjs-app
npm install --save-dev --package-lock ./vendor/catapultjs-adonisjs.tgz
```

Si `.env` manque, copie `.env.example` vers `.env` et génère une clé avec `node ace generate:key`. Lance `npm run dev` pour démarrer l’application en local.

## Tester le déploiement

Renseigne la cible SSH et le chemin distant dans `config/deploy.ts`. L’exemple utilise Compose avec `compose.yml`. Prépare le fichier `shared/.env` sous le chemin de déploiement distant avec les valeurs du serveur, puis lance :

```sh
node ace deploy:deploy --setup
node ace deploy:status
node ace deploy:run --host=adonis-deploy -- 'uptime'
node ace deploy:deploy
node ace deploy:rollback
```

### Rsync

Pour tester rsync, passe en `mode: 'rsync'`, retire `compose_files` du `store` et ajoute `remove: ['ace:migration:run']` au niveau de `mode`, car le starter n’utilise pas Lucid. Tu peux choisir PM2 ou systemd, comme indiqué dans le [README du package](../../README.md).

L’archive locale est transmise par rsync et copiée dans le build Adonis pour que la dépendance `file:vendor/catapultjs-adonisjs.tgz` reste installable. Pour tester le mode Git, utilise une version publiée du package accessible depuis le serveur et régénère le lockfile.

### PM2

Ajoute `processManager: 'pm2'` au niveau de `mode` dans `config/deploy.ts`. Le fichier `ecosystem.config.cjs` pointe vers `current/build/bin/server.js` sur l’hôte. Installe PM2 pour l’utilisateur SSH et renseigne le `.env` partagé avant le déploiement.

### Build local ou en conteneur

Passe en `mode: 'upload'` depuis la variante rsync et retire `rsync_excludes` du `store` si tu l’as personnalisé. Garde `shared_files` et la désactivation de la tâche de migration. Le build utilise Docker ou Podman par défaut. Pour construire directement sur la machine qui lance le déploiement, ajoute `build: { location: 'local' }` dans le `store`.

Avec PM2, applique la variante commentée dans `ecosystem.config.cjs`. Le serveur compilé se trouve à la racine de la release, sous `current/bin/server.js`.

### Compose

Pour un test local depuis ce dossier, avec le `.env` et l’archive locale préparés :

```sh
podman compose up --build -d
podman compose ps
podman compose down
```

Les mêmes commandes fonctionnent avec `docker compose`. L’application répond sur le port défini par `PORT` dans le `.env` local, ou sur le port 3333 par défaut.

Compose gère le processus applicatif. Le contexte de build conserve l’archive du package et exclut les fichiers `.env`.

### Recettes optionnelles

Pour un déploiement natif avec Caddy, ajoute ce callback dans `start/deploy.ts` et renseigne les paramètres de la recette dans `store` :

```ts
import type { RegisterTasks } from '@catapultjs/adonisjs'

export const registerTasks: RegisterTasks = async () => {
  await import('@catapultjs/adonisjs/recipes/caddy')
}
```
