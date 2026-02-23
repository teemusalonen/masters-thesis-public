FROM maven:3.9-eclipse-temurin-21-alpine AS base

FROM base AS builder
WORKDIR /app
COPY . .

RUN mvn package -DskipTests

FROM eclipse-temurin:21-jre-alpine AS runner
WORKDIR /app

COPY --from=builder /app/target/springboot-0.0.1-SNAPSHOT.jar .

EXPOSE 9090

CMD ["java", "-jar", "springboot-0.0.1-SNAPSHOT.jar"]
