# syntax=docker/dockerfile:1.7
# Run this build from the pnpm workspace root.

FROM node:24-alpine AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH
RUN corepack enable

# Build
FROM base AS builder
WORKDIR /repo
COPY . .
# Authenticate GitHub Packages through a BuildKit secret.
ARG VXTURE_NPM_REGISTRY
ARG DEPLOY_STAGE=dev
RUN --mount=type=secret,id=node_auth_token \
    --mount=type=cache,id=pnpm,target=/pnpm/store \
    NODE_AUTH_TOKEN="$(cat /run/secrets/node_auth_token 2>/dev/null || true)" \
    pnpm install --frozen-lockfile
RUN if [ "$DEPLOY_STAGE" = production ]; then pnpm audit:cohort --strict --stable --if-framework; fi
RUN pnpm --filter @vxtpl/app build

# Run Next.js standalone as a non-root user.
FROM base AS runner
WORKDIR /app
# Expose release identity to the health endpoint at runtime.
ARG APP_VERSION=dev
ARG GIT_SHA=unknown
ARG BUILD_TIME=unknown
ARG DEPLOY_STAGE=dev
ENV NODE_ENV=production PORT=4000 HOSTNAME=0.0.0.0 \
    APP_VERSION=${APP_VERSION} \
    GIT_SHA=${GIT_SHA} \
    BUILD_TIME=${BUILD_TIME} \
    DEPLOY_STAGE=${DEPLOY_STAGE}
RUN addgroup -S nodejs && adduser -S nextjs -G nodejs
COPY --from=builder /repo/portals/app/.next/standalone ./
COPY --from=builder /repo/portals/app/.next/static ./portals/app/.next/static
COPY --from=builder /repo/portals/app/public ./portals/app/public
USER nextjs
EXPOSE 4000
CMD ["node", "portals/app/server.js"]
