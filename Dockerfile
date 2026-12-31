# Builds the game, then keeps only what the server needs.
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html vite.config.js ./
COPY src src
COPY public public
COPY tools/pack.mjs tools/squeeze.mjs tools/
RUN npm run build

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8096 DATA_FILE=/data/ride.db
COPY package.json ./
COPY server server
COPY admin admin
# the credits, legal pages and controls are written once, for the game and the web pages
COPY src/legal.js src/keys.js src/
# The server reads place names and roads from the game's own map.
COPY public/data/city.json public/data/roads.bin public/data/
COPY --from=build /app/dist dist
RUN mkdir -p /data && chown node:node /data
USER node
EXPOSE 8096
HEALTHCHECK --interval=30s --timeout=4s --start-period=20s CMD ["node", "-e", "fetch('http://127.0.0.1:'+process.env.PORT+'/healthz').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "server/index.js"]
