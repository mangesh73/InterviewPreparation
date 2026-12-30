FROM node:24-bookworm-slim AS ui
WORKDIR /ui
COPY frontend/package*.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/angular.json frontend/tsconfig.json ./
COPY frontend/src ./src
RUN npm run build -- --configuration production

FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /src
COPY backend/pom.xml .
COPY backend/src/main ./src/main
COPY --from=ui /ui/dist/hub/browser/ ./src/main/resources/static/
RUN mvn -B package -DskipTests

FROM eclipse-temurin:21-jre-jammy
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*
COPY --from=build /src/target/hub-1.0.0.jar /app/hub.jar
ENV SPRING_PROFILES_ACTIVE=prod
USER 10001
ENTRYPOINT ["java","-jar","/app/hub.jar"]
