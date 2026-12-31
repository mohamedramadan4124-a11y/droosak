FROM node:22-alpine AS frontend
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html vite.config.js ./
COPY demo ./demo
COPY src ./src
# The publishable key is public and is built into the website.
ARG VITE_CLERK_PUBLISHABLE_KEY
RUN test -n "$VITE_CLERK_PUBLISHABLE_KEY" || (echo "Set the VITE_CLERK_PUBLISHABLE_KEY build argument" && exit 1)
RUN npm run build

FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev
COPY backend/ ./
COPY --from=frontend /app/dist /app/dist
USER node
EXPOSE 5000
CMD ["node", "server.js"]
