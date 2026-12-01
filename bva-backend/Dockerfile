# API de BVA. Se construye desde la RAÍZ del monorepo porque depende de ../agents:
#   docker build -f bva-backend/Dockerfile -t bva-api .
# Variables: las mismas de bva-backend/.env.example (nunca se copian a la imagen).

FROM node:20-bookworm-slim AS build
WORKDIR /app
COPY agents/package.json agents/package-lock.json* agents/
RUN npm --prefix agents ci
COPY bva-backend/package.json bva-backend/package-lock.json* bva-backend/
RUN npm --prefix bva-backend ci
COPY agents agents
COPY bva-backend bva-backend
RUN npm --prefix bva-backend run build \
 && npm --prefix bva-backend prune --omit=dev \
 && npm --prefix agents prune --omit=dev

FROM node:20-bookworm-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/agents/package.json agents/package.json
COPY --from=build /app/agents/dist agents/dist
COPY --from=build /app/agents/node_modules agents/node_modules
COPY --from=build /app/bva-backend/package.json bva-backend/package.json
COPY --from=build /app/bva-backend/dist bva-backend/dist
COPY --from=build /app/bva-backend/node_modules bva-backend/node_modules
WORKDIR /app/bva-backend
# Carpeta de archivos subidos (volumen en docker-compose.yml).
RUN mkdir -p /data/files && chown node:node /data/files
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||4000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/server.js"]
