FROM maven:3.10.2-eclipse-temurin-21-alpine AS dev
WORKDIR /app
COPY pom.xml ./
RUN mvn -B dependency:go-offline
COPY src ./src
CMD ["mvn", "spring-boot:run"]

FROM maven:3.10.2-eclipse-temurin-21-alpine AS build
WORKDIR /app
COPY pom.xml ./
RUN mvn -B dependency:go-offline
COPY src ./src
RUN mvn package -DskipTests

FROM eclipse-temurin:21-jre-alpine AS prod
RUN addgroup -S app && adduser -S app -G app
USER app
COPY --from=build /app/target/*.jar /app/app.jar
ENTRYPOINT ["java", "-jar", "/app/app.jar"]

## ========================
## STEP 1: Build with maven
## ========================
#FROM maven:4.0.0-rc-7-eclipse-temurin-21 as build
#WORKDIR /app
#
## Copy pom.xml to put it in cache
#COPY pom.xml .
#RUN mvn -B dependency:go-offline
#
## Copy source code
#COPY src ./src
#
## Compile with skip tests, otherwise it will try to connect to the db
#RUN mvn -B package -DskipTests
#
## =================
## STEP 2: Execution
## =================
#FROM eclipse-temurin:21-jre-alpine AS prod
#WORKDIR /app
#
## Don't run the app in root
#RUN useradd --system --no-create-home spring
#USER spring
#
## Get the jar made by the build
#COPY --from=build /app/target/*.jar app.jar
#
#EXPOSE 8080
#ENTRYPOINT ["java", "-jar", "app.jar"]
