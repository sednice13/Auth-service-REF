# Use an official Node.js runtime as the base image
FROM node:14

# Set the working directory in the container to /app
WORKDIR /app

# Copy package.json and package-lock.json
COPY package*.json ./

# Install project dependencies
RUN npm install

# Copy other directories and files
COPY src/ ./src/
COPY test/ ./test/
COPY .babelrc ./
COPY deployment.yaml ./
COPY Dockerfile ./
COPY service.yaml ./
COPY README.md ./
COPY private.pem ./
COPY public.pem ./

# The app listens on port 8080, so let Docker know about it
EXPOSE 8089

# Define the command to run the app
CMD [ "npm", "start", "prod"]