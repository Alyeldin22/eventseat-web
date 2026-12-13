# syntax=docker/dockerfile:1.7
# EventSeat web: build the Angular app, serve it with an unprivileged nginx
# that also proxies /api (REST + Socket.io) to the API.

ARG NODE_VERSION=22

FROM node:${NODE_VERSION}-alpine AS build
WORKDIR /app
ENV HUSKY=0 \
    NG_CLI_ANALYTICS=false
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM nginxinc/nginx-unprivileged:1.27-alpine AS runtime
# Only API_* variables are substituted into the template, so nginx's own $vars survive.
ENV API_UPSTREAM=http://api:4000 \
    NGINX_ENVSUBST_FILTER=^API_
COPY nginx/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist/eventseat-web/browser /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=5 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
