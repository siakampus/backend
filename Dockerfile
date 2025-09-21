# syntax=docker/dockerfile:1

# syntax=docker/dockerfile:1
ARG NODE_VERSION=22.14.0
FROM node:${NODE_VERSION}-alpine

ENV NODE_ENV=development
WORKDIR /usr/src/app

# Copy package files first
COPY package*.json ./

# Install all dependencies (including dev)
RUN npm install

# Copy the rest of the project
COPY . .

# Expose port for development
EXPOSE 8000

# Start the app in development mode (use nodemon if available)
CMD ["npm", "run", "dev"]