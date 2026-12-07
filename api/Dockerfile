FROM node:20.18-alpine
WORKDIR /app
COPY dist/index.mjs ./index.mjs
ENV NODE_ENV=production PORT=4010
EXPOSE 4010
CMD ["node", "index.mjs"]
