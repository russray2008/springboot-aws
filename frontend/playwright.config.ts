import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests against the packaged app (Spring Boot + Angular).
 * Needs the local containers (docker compose up -d) and a built jar (mvn package).
 * Starts the jar with the "local" profile unless something is already listening on 8080.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:8080/spring-boot-aws/',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chrome', use: { ...devices['Desktop Chrome'], channel: 'chrome' } }],
  webServer: {
    command: 'java -jar ../target/springboot-aws.jar --spring.profiles.active=local',
    url: 'http://localhost:8080/spring-boot-aws/actuator/health',
    reuseExistingServer: !process.env['CI'],
    timeout: 120_000,
  },
});
