# syntax=docker/dockerfile:1
ARG NODE_VERSION=22.14.0
FROM node:${NODE_VERSION}-alpine

# Install pnpm globally
RUN npm install -g pnpm

WORKDIR /usr/src/app

# Copy package files first
COPY package*.json ./

# Install all dependencies using pnpm
RUN pnpm install

# Copy the rest of the project
COPY . .

# Use a shell script to avoid auto-starting services
CMD ["sh", "-c", "echo 'Container ready! Follow the README.md for setup steps.' && tail -f /dev/null"]