# Sitio de BVA servido con Nginx (alternativa a Cloudflare Pages o Netlify).
#   docker build -f bva-frontend/Dockerfile -t bva-web --build-arg VITE_SITE_URL=https://bva.cr --build-arg VITE_API_URL=https://bva.cr/api .
# Las VITE_* se fijan al construir y son públicas: nunca pase secretos aquí.

FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY bva-frontend/package.json bva-frontend/package-lock.json ./
RUN npm ci
COPY bva-frontend ./
ARG VITE_SITE_URL=""
ARG VITE_API_URL=""
ARG VITE_CONTACT_EMAIL=""
ARG VITE_CONTACT_WHATSAPP=""
ARG VITE_LEGAL_COMPANY=""
ARG VITE_LEGAL_ID=""
ARG VITE_LEGAL_ADDRESS=""
ARG VITE_LEGAL_HOSTING=""
ARG VITE_BOOKING_URL=""
RUN npm run build

FROM nginx:1.27-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/_csp.nginx /etc/nginx/bva-csp.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
