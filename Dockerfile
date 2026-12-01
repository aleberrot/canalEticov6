FROM node:24-alpine AS build
WORKDIR /build
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_CANAL_API_URL
ENV VITE_CANAL_API_URL=$VITE_CANAL_API_URL
RUN npm run check && npm run build

FROM nginx:stable-alpine
COPY deployment/server-nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /build/dist /usr/share/nginx/html
EXPOSE 80
