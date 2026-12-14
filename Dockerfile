# Single-container build for Google Cloud Run (serves API, WebSockets, and built React PWA)
FROM node:22-alpine AS builder
WORKDIR /app

# Install native build dependencies for bcrypt
RUN apk add --no-cache python3 make g++

COPY package.json package-lock.json tsconfig.json ./
COPY shared/package.json shared/tsconfig.json ./shared/
COPY server/package.json server/tsconfig.json ./server/
COPY client/package.json client/tsconfig.json ./client/

RUN npm ci

COPY shared ./shared
COPY server ./server
COPY client ./client

RUN npm run build:shared && npm run build:server && cd client && npx tsc && npx vite build

FROM node:22-alpine AS runtime
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080
ENV SERVE_CLIENT_DIR=/app/client/dist
ENV TZ=America/New_York

RUN apk add --no-cache python3 make g++

COPY package.json package-lock.json ./
COPY shared/package.json ./shared/
COPY server/package.json ./server/
COPY client/package.json ./client/

RUN npm ci --omit=dev --workspace=@openfamily/shared --workspace=@openfamily/server \
    && apk del python3 make g++

COPY --from=builder /app/shared/dist ./shared/dist
COPY --from=builder /app/server/dist ./server/dist
COPY --from=builder /app/client/dist ./client/dist

EXPOSE 8080
CMD ["node", "server/dist/index.js"]
