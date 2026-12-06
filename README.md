# springboot-aws
Angular.js, Springboot, and Postgres

This project is a framework to running AmazonAWS service through the use of Spring and Spring Cloud.  See Wiki for details about this project. 


## Building and testing

Requires Java 27 and Docker. Built on Spring Boot 4.2 and Spring Cloud AWS 4.2 (AWS SDK v2), with an Angular 22 front end in `frontend/`. The Maven Wrapper (`./mvnw`) pins the Maven version, and Maven downloads its own Node.js into `frontend/node`.

| Command | What it does | Time |
|---|---|---|
| `./mvnw verify` | Everything below; fails on any problem. Needs Docker running. | ~15–20 s |
| `./mvnw package -Pquick` | Backend only: compile and package, no tests, checks or front end | ~1–5 s |
| `./mvnw spotless:apply` | Reformat the Java code | |
| `cd frontend && npm run format` | Reformat the Angular code | |
| `cd frontend && npm run e2e` | Browser tests in Chrome (needs `docker compose up -d` and a built jar) | ~5 s |

What `./mvnw verify` checks:

- **Static analysis:** the Java code is compiled with [Error Prone](https://errorprone.info), and any compiler or Error Prone warning fails the build. The Angular code is checked by angular-eslint, including its accessibility rules.
- **Formatting:** Spotless (Eclipse formatter, settings in `config/eclipse-formatter.xml`) for Java, Prettier for Angular.
- **Unit tests:** JUnit 5 and Mockito for Java (`*Test.java`), Vitest for Angular (`*.spec.ts`).
- **Integration tests** (`*IT.java`): start the whole app on its embedded Tomcat, with PostgreSQL 19 and an S3 emulator in throwaway Docker containers (Testcontainers). They cover the full customer lifecycle and the server configuration: context path, upload size limits, error statuses, health check and the bundled front end.
- **Coverage:** JaCoCo for Java (unit and integration tests combined; at least 80% of lines and 70% of branches) and Vitest for Angular (at least 80% of statements, functions and lines, and 75% of branches). Reports: `target/site/jacoco/index.html` and `frontend/coverage/index.html`.

GitHub Actions (`.github/workflows/build.yml`) runs `verify` and the browser tests on every push and pull request, and keeps the reports as a downloadable artifact. Dependabot (`.github/dependabot.yml`) opens weekly update pull requests for Maven, npm, GitHub Actions and the Docker images.

## Running

### Locally

```
docker compose up -d                                   # PostgreSQL (port 5434) and an S3 emulator (port 9090)
./mvnw spring-boot:run -Dspring-boot.run.profiles=local
```

Then open http://localhost:8080/spring-boot-aws/. In Eclipse, use the `springboot-aws (local)` run configuration (run `./mvnw package -DskipTests` once first so the front end is built).

#### Moving local data from PostgreSQL 17

The database now runs PostgreSQL 19 and keeps its data in a new Docker volume, `springboot-aws_springboot-aws-postgres`. PostgreSQL cannot open another major version's files, so the old volume (`springboot-aws_springboot-aws-data`) is left alone. To bring existing customers across:

1. Stop the Spring Boot app, so nothing changes the data during the move.
2. While PostgreSQL 17 is still running, export the database. The file goes in your home folder, outside the repository, because it contains customer data:

   ```
   docker exec springboot-aws pg_dump -U springboot_aws -d rds_demo --clean --if-exists > ~/rds_demo.sql
   ```

3. Start PostgreSQL 19 on the new volume; `--wait` returns once it accepts connections:

   ```
   docker compose up -d --wait
   ```

4. Load the export. `ON_ERROR_STOP` makes `psql` stop and fail at the first error instead of carrying on with a partial restore:

   ```
   docker exec -i springboot-aws psql -v ON_ERROR_STOP=1 -U springboot_aws -d rds_demo < ~/rds_demo.sql
   ```

5. Check your customers in the app. Then delete the export and the old volume. `docker compose down -v` does not remove the old volume, because `compose.yaml` no longer names it:

   ```
   rm ~/rds_demo.sql
   docker volume rm springboot-aws_springboot-aws-data
   ```

Photos are stored in the S3 emulator's own volume, which is unchanged.

### Working on the front end

With the Spring Boot app running, start the Angular dev server, which reloads on every change and forwards API calls to port 8080:

```
cd frontend
npm install
npm start
```

Then open http://localhost:4200/spring-boot-aws/.

### Against AWS

Set the database connection and AWS credentials as environment variables, then run without the `local` profile:

- `DB_URL` (for example `jdbc:postgresql://<rds-endpoint>:5432/rds_demo`), `DB_USERNAME`, `DB_PASSWORD`
- AWS credentials from any standard source: `AWS_ACCESS_KEY_ID`/`AWS_SECRET_ACCESS_KEY`, `AWS_PROFILE`, or an instance role
- The S3 bucket is set by `app.s3.bucket` in `application.properties`
