# Single-stage build: better-sqlite3 is a native module, so it's compiled
# and run in the same image to avoid ABI/glibc mismatches.
FROM node:22-bookworm-slim

WORKDIR /app

# Build tools required to compile better-sqlite3's native binding.
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

ENV NODE_ENV=production
EXPOSE 3000

# Apply any pending Drizzle migrations to the volume-mounted database,
# then start the server. Railway sets PORT; `next start` honors it.
CMD ["sh", "-c", "npm run db:migrate && npm run start"]
