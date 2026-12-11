# Inside Track Resume Studio: hosted staff beta image.
# Node 24 LTS on Debian, plus LibreOffice so Word uploads can be shown as the original document.
FROM node:24-bookworm-slim

# LibreOffice Writer (DOCX -> PDF) and metric-compatible fonts:
# Carlito = Calibri, Caladea = Cambria, Liberation = Arial / Times New Roman / Courier New.
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      libreoffice-writer-nogui \
      fonts-crosextra-carlito fonts-crosextra-caladea fonts-liberation fonts-dejavu-core \
      ca-certificates openssl \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# Install dependencies first so code changes don't redo this layer.
# postinstall runs `prisma generate`, which needs the schema and config.
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci --no-audit --no-fund

COPY . .
# The build never touches the real database; this throwaway path keeps it off the volume.
RUN DATABASE_URL="file:/tmp/build.db" npm run build

ENV NODE_ENV=production \
    PORT=3000 \
    DATABASE_URL="file:/data/app.db" \
    DOCX_TO_PDF=libreoffice \
    HOME=/tmp
EXPOSE 3000
CMD ["node", "scripts/start-prod.mjs"]
