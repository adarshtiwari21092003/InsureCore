FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY prisma ./prisma
COPY tsconfig.json ./
COPY src ./src
RUN npx prisma generate && npx tsc
EXPOSE 4005
CMD ["sh","-c","npx prisma db push && node dist/src/server.js"]
