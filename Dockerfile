FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
RUN mkdir -p log
EXPOSE 4000
CMD ["sh", "-c", "node runScripts.js && node server.js"]
