FROM node:24-slim AS build
WORKDIR /usr/src/app

COPY package*.json ./

RUN npm install --omit=dev --ignore-scripts

COPY . .

# Stage 2: Production
FROM node:24-slim
WORKDIR /usr/src/app

COPY --from=build /usr/src/app/ ./

EXPOSE __PORT__

CMD ["node", "src/server.js"]
