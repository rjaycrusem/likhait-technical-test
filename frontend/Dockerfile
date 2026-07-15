FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install the exact locked dependencies, including platform-specific Rollup and
# esbuild binaries used by Alpine Linux.
RUN npm ci --include=optional

# Copy the rest of the application
COPY . .

# Expose port
EXPOSE 5173

# Start the development server
CMD ["npm", "run", "dev", "--", "--host"]
