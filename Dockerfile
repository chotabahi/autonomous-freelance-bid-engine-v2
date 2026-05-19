# Use Node.js 24 as the base image
FROM node:24-slim

# Enable pnpm via corepack
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable

# Set the working directory
WORKDIR /app

# Copy the entire monorepo into the container
COPY . .

# Install dependencies (respecting the workspace structure)
RUN pnpm install --frozen-lockfile

# Build all workspace packages (including api-server, db, etc.)
RUN pnpm run build

# Set production environment
ENV NODE_ENV=production

# Cloud Run defaults to port 8080, but can be overridden
ENV PORT=8080
EXPOSE 8080

# Start the compiled API server bundle
CMD ["node", "--enable-source-maps", "./artifacts/api-server/dist/index.mjs"]
