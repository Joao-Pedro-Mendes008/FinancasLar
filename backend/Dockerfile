# Stage 1: Build with Maven & JDK 21
FROM maven:3.9.9-eclipse-temurin-21 AS build
WORKDIR /app

COPY pom.xml .
RUN mvn -B -q dependency:go-offline

COPY src ./src
RUN mvn -B -q package -DskipTests

# Stage 2: Lightweight JRE 21 runtime
FROM eclipse-temurin:21-jre
WORKDIR /app

RUN useradd --create-home --shell /bin/sh appuser
COPY --from=build /app/target/backend-0.0.1-SNAPSHOT.jar /app/app.jar
RUN chown -R appuser:appuser /app

USER appuser

ENV PORT=8080
EXPOSE 8080

ENTRYPOINT ["java", "-XX:+UseContainerSupport", "-XX:MaxRAMPercentage=75.0", "-jar", "/app/app.jar"]
