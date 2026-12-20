FROM node:26-alpine

WORKDIR /build

COPY package.json package-lock.json .

RUN npm ci

COPY . .

EXPOSE 10000

CMD ["npm", "start"]