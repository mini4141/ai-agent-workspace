FROM node:20.18-alpine
WORKDIR /app
COPY dist/server.mjs ./server.mjs
ENV NODE_ENV=production PORT=4011
EXPOSE 4011
CMD ["node", "server.mjs"]
