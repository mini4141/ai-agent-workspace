FROM node:20.18-alpine
WORKDIR /app
COPY dist/http.mjs ./http.mjs
ENV NODE_ENV=production PORT=4012
EXPOSE 4012
CMD ["node", "http.mjs"]
