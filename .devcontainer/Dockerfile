FROM node:20-slim

# Install system dependencies and development tools
RUN apt-get update && export DEBIAN_FRONTEND=noninteractive \
    && apt-get -y install --no-install-recommends \
        git \
        curl \
        postgresql-client \
        vim \
        sudo \
        wget \
        gnupg \
        libxss1 \
        libgconf-2-4 \
        libnss3 \
        libxrandr2 \
        libappindicator1 \
        libpangoxft-1.0-0 \
        fonts-liberation \
        libgcc1 \
        libappindicator3-1 \
        libssl3 \
    && apt-get clean -y \
    && rm -rf /var/lib/apt/lists/*

# Add node user to sudoers
RUN echo "node ALL=(ALL) NOPASSWD:ALL" > /etc/sudoers.d/node \
    && chmod 0440 /etc/sudoers.d/node

# Install pnpm
RUN npm install -g pnpm

# Set up pnpm home directory early for global packages
ENV PNPM_HOME=/home/node/.pnpm
ENV PATH=$PNPM_HOME:$PATH
ENV SHELL=/bin/bash

# Initialize pnpm global bin directory
RUN pnpm setup

# Install global packages for development
RUN pnpm add -g nodemon prisma

# Set the working directory
WORKDIR /workspace

# Copy all source code (respecting .dockerignore)
COPY . .

# Set environment variables
ENV NODE_ENV=development
ENV PATH=/workspace/node_modules/.bin:$PATH

# Change ownership of the workspace to the node user
RUN mkdir -p /workspace/node_modules && \
    chown -R node:node /workspace

# Switch to the node user for security
USER node

# Install dependencies
RUN pnpm install

# Generate Prisma client
RUN pnpm run gen:orm || true

# Keep container running
CMD ["sleep", "infinity"]
