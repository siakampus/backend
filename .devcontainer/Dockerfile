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

# Install global npm packages for development
RUN npm install -g nodemon prisma

# Set the working directory
WORKDIR /workspace

# Set environment variables
ENV NODE_ENV=development
ENV PATH=/workspace/node_modules/.bin:$PATH
ENV NPM_CONFIG_PREFIX=/home/node/.npm-global

# Set npm global directory and add to PATH
RUN mkdir -p /home/node/.npm-global && \
    chown -R node:node /home/node/.npm-global
ENV PATH=/home/node/.npm-global/bin:$PATH

# Change ownership of the workspace to the node user
RUN mkdir -p /workspace/node_modules && \
    chown -R node:node /workspace

# Switch to the node user for security
USER node

# Keep container running
CMD ["sleep", "infinity"]
