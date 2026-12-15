FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY --chown=node:node . .
RUN chown -R node:node /app
USER node
RUN npm run build
EXPOSE 3005
CMD ["npm","run","start"]
