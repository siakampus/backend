# Use Node.js 22 with Alpine Linux for development
FROM node:22-alpine

# Install system dependencies
RUN apk add --no-cache \
    git \
    bash \
    curl \
    wget \
    openssh-client \
    ca-certificates

# Set the working directory
WORKDIR /workspace

# Create a non-root user
RUN addgroup -g 1000 node \
    && adduser -u 1000 -G node -s /bin/bash -D node

# Install global npm packages for development
RUN npm install -g nodemon prisma

# Set environment variables
ENV NODE_ENV=development
ENV PATH=/workspace/node_modules/.bin:$PATH

# Change ownership of the workspace to the node user
RUN chown -R node:node /workspace

# Switch to the node user
USER node

# Keep container running
CMD ["sleep", "infinity"]
