# syntax=docker/dockerfile:1

FROM node:22-slim

# Prisma engines require openssl on slim Debian images
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy dependency manifests and Prisma schema first for better layer caching
COPY package*.json ./
COPY prisma.config.ts ./
COPY prisma ./prisma

# Install dependencies (includes tsx used by `npm run server`)
RUN npm ci

# Generate Prisma client
RUN npx prisma generate

# Copy application source
COPY . .

ENV NODE_ENV=production
EXPOSE 3100

# Run production server (no watch mode)
CMD ["npm", "run", "server"]
