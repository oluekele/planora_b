# Stage 1: Build
FROM node:20-alpine AS build
WORKDIR /app

COPY package*.json tsconfig*.json ./
RUN npm ci

COPY . .
RUN npx prisma generate
RUN npm run build


# Stage 2: Production
FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production

RUN apk --no-cache upgrade

COPY --from=build /app/dist ./dist
COPY package*.json ./
RUN npm ci --omit=dev

EXPOSE 4000
CMD ["node", "dist/index.js"]
