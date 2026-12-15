# Build stage
FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
ARG VITE_APP_NAME="Aether"
ARG VITE_API_BASE_URL="http://localhost:8000/api/v1"
ARG VITE_WS_URL="ws://localhost:8000/ws"
ARG VITE_WEBRTC_SIGNALING_URL="ws://localhost:8000/webrtc/signal"
ARG VITE_ENABLE_BACKEND_INTEGRATION="false"

ENV VITE_APP_NAME=$VITE_APP_NAME
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_WS_URL=$VITE_WS_URL
ENV VITE_WEBRTC_SIGNALING_URL=$VITE_WEBRTC_SIGNALING_URL
ENV VITE_ENABLE_BACKEND_INTEGRATION=$VITE_ENABLE_BACKEND_INTEGRATION

RUN npm run build

# Runtime stage (static Nginx)
FROM nginx:1.27-alpine AS runner
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
