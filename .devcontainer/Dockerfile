FROM node:20-slim

# Install system dependencies and development tools
RUN apt-get update && export DEBIAN_FRONTEND=noninteractive \
    && apt-get -y install --no-install-recommends \
    git \
    curl \
    procps \
    postgresql-client \
    vim \
    sudo \
    wget \
    gnupg \
    libxss1 \
    libnss3 \
    libxrandr2 \
    fonts-liberation \
    libgcc-s1 \
    libssl3 \
    openssl \
    && apt-get clean -y \
    && rm -rf /var/lib/apt/lists/*


# Add node user to sudoers
RUN echo "node ALL=(ALL) NOPASSWD:ALL" > /etc/sudoers.d/node \
    && chmod 0440 /etc/sudoers.d/node

# Symlink ps to /usr/local/bin to ensure it's always found
RUN ln -s /usr/bin/ps /usr/local/bin/ps

# Install pnpm globally via corepack (more reliable in Docker)
RUN corepack enable && corepack prepare pnpm@latest --activate

# Set up pnpm environment variables
ENV PNPM_HOME=/home/node/.local/share/pnpm
ENV PATH=/home/node/.local/share/pnpm:/workspace/node_modules/.bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
ENV SHELL=/bin/bash

# Install global packages for development
RUN pnpm add -g nodemon prisma

# Set the working directory
WORKDIR /workspace

# Set environment variables
ENV NODE_ENV=development

# Change ownership of the workspace to the node user
RUN mkdir -p /workspace/node_modules && \
    chown -R node:node /workspace

# Switch to the node user for security
USER node

# Keep container running
CMD ["sleep", "infinity"]