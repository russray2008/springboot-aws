# Release notes

## 1.0.0 (2026-12-05)

A full modernization of the 2017 demo: current Spring Boot, AWS SDK and Java, a rewritten Angular front end, local development without an AWS account, and an automated build that tests and checks everything.

### Upgrades

| | Before | Now |
|---|---|---|
| Java | 8 | 27 |
| Spring Boot | 1.5.1 | 4.2.0 (Spring Framework 7.1, Hibernate 7.4, embedded Tomcat 11) |
| AWS library | Spring Cloud AWS 1.1.3 (discontinued), AWS SDK v1 | Spring Cloud AWS 4.2.2 (`io.awspring.cloud`), AWS SDK v2 |
| Front end | AngularJS 1.3.0 (end of life since 2022) | Angular 22.3, TypeScript |
| Styling | Bootstrap 3, Font Awesome 4 (files were missing from the repo) | Bootstrap 5.3, Bootstrap Icons |
| PostgreSQL driver | 42.0.0 | 42.7 (managed by Spring Boot) |
| Lombok | 1.16.14 | 1.18 (managed by Spring Boot) |
| Build | Maven, no wrapper | Maven 3.10.2 via the Maven Wrapper (`./mvnw`) |

Removed unused libraries: Jackson 1.x, Commons IO, org.json and Joda-Time. Removed the bundled AngularJS, Underscore, Moment and pagination scripts.

### Breaking changes

- **Configuration.** The RDS lookup by instance name (`aws-config.xml`) no longer exists in Spring Cloud AWS. The database is now set with standard Spring Boot settings via the `DB_URL`, `DB_USERNAME` and `DB_PASSWORD` environment variables.
- **AWS credentials** come from the standard AWS sources (`AWS_ACCESS_KEY_ID`/`AWS_SECRET_ACCESS_KEY`, `AWS_PROFILE`, or an instance role) instead of the `ACCESSKey`/`SECRETKey` properties.
- **S3 bucket** is configurable with `app.s3.bucket` (default `russray2008-java-aws-demo`).
- **API: `dateOfBirth`** is now a plain date (`"1815-12-10"`) instead of a timestamp (`"1815-12-10T05:00:00.000Z"`).
- **Requires Java 27** to build and run.
- **The jar** is now `target/springboot-aws.jar`.

### New

- **Local development without AWS.** `compose.yaml` starts PostgreSQL 17 (port 5434) and an S3 emulator (port 9090). The `local` Spring profile points the app at them.
- **Eclipse run configuration** `springboot-aws (local)` in `launch/`.
- **Front end.** All four pages were rewritten in Angular 22 with the same features and page addresses:
  - form validation with messages, and a 10 MB photo size check before upload
  - error messages when saving, loading or deleting fails
  - an accessible navigation bar
- **Angular dev server** (`npm start` in `frontend/`): reloads on every change and forwards API calls to the Spring Boot app.

### Fixes

- **Uploads over 1 MB were rejected.** Embedded Tomcat's default limit stopped most phone photos. The limit is now 10 MB.
- **Uploads just over the limit got a cut-off response.** Tomcat now sends a complete `413 Content Too Large`.
- **Birth dates were saved wrong from the web form.** The old form sent the weekday number instead of the day of the month.
- **Birth dates could display one day off,** depending on the server's time zone.
- **Bad requests returned `500 Internal Server Error`.** They now get proper statuses:
  - `400` for a missing field, invalid date or non-numeric id
  - `405` for an unsupported method
  - `413` for an upload that is too large
- **Uploads wrote a temporary copy of every photo** into the app's working folder and never removed it. They now stream directly to S3.

### Build, tests and quality checks

`./mvnw verify` builds everything and fails on any problem:

- **Static analysis:**
  - Java is compiled with Error Prone, and compiler warnings fail the build.
  - Angular is checked by angular-eslint, including its accessibility rules.
- **Formatting:**
  - Java uses Spotless with the Eclipse formatter (`config/eclipse-formatter.xml`); fix with `./mvnw spotless:apply`.
  - Angular uses Prettier; fix with `npm run format`.
- **Unit tests:** JUnit 5 and Mockito for the controller and S3 service; Vitest for the Angular service and all pages.
- **Integration tests:** the whole app runs on embedded Tomcat, with PostgreSQL and S3 in Docker (Testcontainers). They cover:
  - the customer lifecycle, including the photo in S3
  - the context path
  - upload limits
  - error statuses
  - the health check
  - serving the front end
- **Coverage thresholds:**
  - JaCoCo for Java: at least 80% of lines and 70% of branches. This release: 96.8% of lines.
  - Vitest for Angular: at least 80% of statements. This release: 97.6%.
- **Browser tests:** Playwright in Chrome runs create, search, view and delete (`npm run e2e`).
- **Faster builds:**
  - npm packages are only reinstalled when they change.
  - `./mvnw package -Pquick` builds the backend in seconds.
- **CI:** GitHub Actions runs the full build and the browser tests on every push and pull request, and keeps the test and coverage reports.
- **Dependabot:** weekly update pull requests for Maven, npm, GitHub Actions and the Docker images.

### Not verified

This release was tested against the local PostgreSQL and S3 containers, not against a real AWS account (RDS and S3).
