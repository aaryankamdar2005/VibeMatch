# Stage 1: Build the React/Vite client with same-origin /api base URL
FROM node:22-alpine AS client-builder
WORKDIR /app/client

COPY client/package*.json ./
RUN npm ci

COPY client/ ./
ARG VITE_API_BASE_URL=/api
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
RUN npm run build

# Stage 2: Production Node.js/Express server serving API + built client on port 7860
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=7860

COPY server/package*.json ./server/
RUN cd server && npm ci --omit=dev

COPY server/ ./server/
COPY --from=client-builder /app/client/dist ./client/dist

# Hugging Face Spaces runs containers as non-root user 1000
RUN chown -R node:node /app
USER node

EXPOSE 7860
WORKDIR /app/server
CMD ["node", "src/server.js"]
