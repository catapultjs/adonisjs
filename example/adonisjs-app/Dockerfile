FROM node:24-bookworm-slim AS build

WORKDIR /app
COPY package.json package-lock.json ./
COPY vendor/catapultjs-adonisjs.tgz ./vendor/
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-bookworm-slim AS production

ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/build/ ./
RUN npm ci --omit=dev
USER node
EXPOSE 3333
CMD ["node", "bin/server.js"]
