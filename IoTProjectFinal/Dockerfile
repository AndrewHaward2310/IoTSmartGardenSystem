FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev

# Force rebuild by invalidating cache
ARG BUILD_TIME=unknown
RUN echo "Build time: $BUILD_TIME"

COPY . .

EXPOSE 3000

CMD ["npm", "start"]
