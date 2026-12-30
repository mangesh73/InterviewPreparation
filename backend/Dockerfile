FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /src
COPY pom.xml .
COPY src src
RUN mvn -B package -DskipTests
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /src/target/hub-1.0.0.jar /app/hub.jar
ENV SPRING_PROFILES_ACTIVE=prod
USER 10001
ENTRYPOINT ["java","-jar","/app/hub.jar"]
