# *****************************
# *** STAGE 0: Shared base ****
# *****************************
FROM node:24.21.0-alpine AS base
# corepack prepare makes a single network request to the npm registry and has no
# built-in retry. Transient registry failures (HTTP 429, timeout, DNS) are not
# uncommon, so retry with a linear backoff.
RUN set -eu; \
    corepack enable; \
    n=0; \
    until corepack prepare pnpm@12.14.0 --activate; do \
      n=$((n + 1)); \
      if [ "$n" -ge 5 ]; then echo "corepack prepare failed after $n attempts" >&2; exit 1; fi; \
      echo "corepack prepare attempt $n failed, retrying in $((n * 10))s..." >&2; \
      sleep $((n * 10)); \
    done

# *****************************
# *** STAGE 1: Dependencies ***
# *****************************
FROM base AS deps
# Check https://github.com/nodejs/docker-node/tree/b4117f9333da4138b03a546ec926ef50a31506c3#nodealpine to understand why libc6-compat might be needed.
RUN apk add --no-cache libc6-compat python3 make g++
RUN ln -sf /usr/bin/python3 /usr/bin/python

### Install all workspace dependencies in one place
WORKDIR /app
RUN apk add git
COPY . .
RUN pnpm install --frozen-lockfile


# *****************************
# ****** STAGE 2: Build *******
# *****************************
FROM base AS builder
RUN apk add --no-cache --upgrade libc6-compat bash jq

# pass build args to env variables
ARG GIT_COMMIT_SHA
ENV NEXT_PUBLIC_GIT_COMMIT_SHA=$GIT_COMMIT_SHA
ARG GIT_TAG
ENV NEXT_PUBLIC_GIT_TAG=$GIT_TAG
ARG NEXT_OPEN_TELEMETRY_ENABLED
ENV NEXT_OPEN_TELEMETRY_ENABLED=$NEXT_OPEN_TELEMETRY_ENABLED
ARG NEXT_SOURCE_MAPS_ENABLED
ENV NEXT_SOURCE_MAPS_ENABLED=$NEXT_SOURCE_MAPS_ENABLED

ENV NODE_ENV production

### APP
# Copy dependencies and source code from deps stage
WORKDIR /app
COPY --from=deps /app ./

# Build SVG sprite and generate .env.registry with ENVs list and save build args into .env file
RUN set -a && \
    source ./deploy/scripts/build_sprite.sh && \
    ./deploy/scripts/collect_envs.sh ./docs/ENVS.md && \
    set +a

# Next.js collects completely anonymous telemetry data about general usage.
# Learn more here: https://nextjs.org/telemetry
# Uncomment the following line in case you want to disable telemetry during the build.
# ENV NEXT_TELEMETRY_DISABLED 1

# Build app for production
ENV NODE_OPTIONS="--max-old-space-size=8192"
RUN pnpm routes:generate
RUN pnpm run build

# Move the browser source maps, built only with NEXT_SOURCE_MAPS_ENABLED=true, out of the app:
# the image ships none of them, and the source-maps stage below exports them
RUN ./deploy/scripts/extract_source_maps.sh ./.next/static ./source-maps


### FEATURE REPORTER
RUN cd ./deploy/tools/feature-reporter && pnpm run build


### ASSETS DOWNLOADER
RUN cd ./deploy/tools/assets-downloader && pnpm run build

### ENV VARIABLES CHECKER
RUN cd ./deploy/tools/envs-validator && pnpm run build


### FAVICON GENERATOR
# Portable bundle for the runtime image (self-contained node_modules)
RUN pnpm --filter favicon-generator deploy --prod /app/favicon-generator-bundle

### SITEMAP GENERATOR
RUN pnpm --filter sitemap-generator deploy --prod /app/sitemap-generator-bundle

### MULTICHAIN CONFIG GENERATOR
RUN cd ./deploy/tools/multichain-config-generator && pnpm run build

### ESSENTIAL DAPPS CHAINS CONFIG GENERATOR
RUN cd ./deploy/tools/essential-dapps-chains-config-generator && pnpm run build

### llms.txt GENERATOR
RUN cd ./deploy/tools/llms-txt-generator && pnpm run build


### DEV-SERVER ENV FETCHER
RUN pnpm exec tsc -p ./tools/dev-server/tsconfig.json


# *****************************
# *** STAGE 3: Source maps ****
# *****************************
# Not a part of the image. Built on request (`--target source-maps`) to export the browser chunks
# and their source maps; empty unless the build had NEXT_SOURCE_MAPS_ENABLED=true.
FROM scratch AS source-maps
COPY --from=builder /app/source-maps /


# *****************************
# ******* STAGE 4: Run ********
# *****************************
# Production image, copy all the files and run next
FROM node:24.21.0-alpine AS runner
RUN apk add --no-cache --upgrade bash curl jq unzip

### APP
WORKDIR /app

# Uncomment the following line in case you want to disable telemetry during runtime.
# ENV NEXT_TELEMETRY_DISABLED 1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Set the correct permission for prerender cache
RUN mkdir .next
RUN chown nextjs:nodejs .next

COPY --from=builder /app/next.config.js ./
COPY --from=builder /app/public ./public
COPY --from=builder /app/package.json ./package.json

# Copy tools
COPY --from=builder /app/deploy/tools/assets-downloader/dist/index.js ./assets-downloader/index.js
COPY --from=builder /app/deploy/tools/envs-validator/dist/index.js ./envs-validator/index.js
COPY --from=builder /app/deploy/tools/feature-reporter/dist/index.js ./feature-reporter.js
COPY --from=builder /app/deploy/tools/multichain-config-generator/dist ./deploy/tools/multichain-config-generator/dist
COPY --from=builder /app/deploy/tools/llms-txt-generator/dist ./deploy/tools/llms-txt-generator/dist
COPY --from=builder /app/deploy/tools/essential-dapps-chains-config-generator/dist ./deploy/tools/essential-dapps-chains-config-generator/dist

# Copy scripts
## Entrypoint
COPY --chmod=755 ./deploy/scripts/entrypoint.sh .
## ENV validator and client script maker
COPY --chmod=755 ./deploy/scripts/validate_envs.sh .
COPY --chmod=755 ./deploy/scripts/make_envs_script.sh .
## Assets downloader
COPY --chmod=755 ./deploy/scripts/download_assets.sh .
## OG image generator
COPY ./deploy/tools/og-image-generator/index.js ./deploy/tools/og-image-generator/index.js
## Pro API support flag
COPY --chmod=755 ./deploy/scripts/export_pro_api_flag.sh .
## Favicon generator
COPY --chmod=755 ./deploy/scripts/favicon_generator.sh .
COPY --from=builder /app/favicon-generator-bundle ./deploy/tools/favicon-generator
RUN ["chmod", "-R", "777", "./deploy/tools/favicon-generator"]
RUN ["chmod", "-R", "777", "./public"]
## Sitemap generator
COPY --chmod=755 ./deploy/scripts/sitemap_generator.sh .
COPY --from=builder /app/sitemap-generator-bundle ./deploy/tools/sitemap-generator

# Copy ENVs files
COPY --from=builder /app/.env.registry .
COPY --from=builder /app/.env .

# Dev-server env fetcher (compiled script + registry/rules data + committed overrides).
# The image is preset-agnostic: ENVS_PRESET is supplied at runtime (k8s env), and at startup
# the entrypoint runs fetch.js to pull that instance's public config over HTTP.
COPY --from=builder /app/tools/dev-server/fetch.js ./tools/dev-server/fetch.js
COPY ./tools/dev-server/registry.json ./tools/dev-server/registry.json
COPY ./tools/dev-server/envs-rules.json ./tools/dev-server/envs-rules.json
COPY ./.env.extra ./.env.extra

# Automatically leverage output traces to reduce image size
# https://nextjs.org/docs/advanced-features/output-file-tracing
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

ENTRYPOINT ["./entrypoint.sh"]

USER nextjs

EXPOSE 3000

ENV PORT 3000

CMD ["node", "server.js"]
