# syntax=docker/dockerfile:1
ARG NODE_VERSION=22.14.0
FROM node:${NODE_VERSION}-alpine

ENV NODE_ENV=production
WORKDIR /usr/src/app

# Copy package files first
COPY package*.json ./

# Install dependencies
RUN npm ci --omit=dev

# Copy the rest of the project
COPY . .

# Expose port (optional, but left in case you run later)
EXPOSE 8000

# 👇 Do nothing by default
CMD ["sh", "-c", "echo 'Container built. No Prisma and no app running.'"]