package com.home.aws.rest.boot;

import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.http.client.MultipartBodyBuilder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.client.RestTestClient;
import org.springframework.util.MultiValueMap;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.wait.strategy.Wait;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assumptions.assumeTrue;

/**
 * Runs the whole application on its embedded Tomcat (random port) against real PostgreSQL and an S3 emulator in Docker.
 * Checks the server configuration (context path, upload limits, error statuses, health, static front end) and the full
 * customer lifecycle including the photo in S3.
 */
@Testcontainers
@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT)
class CustomerApiIT {

	private static final String BUCKET = "it-bucket";

	private static final String CONTEXT_PATH = "/spring-boot-aws";

	private static final ParameterizedTypeReference<Map<String, Object>> JSON = new ParameterizedTypeReference<>() {
	};

	@Container
	@ServiceConnection
	static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:17");

	@Container
	static GenericContainer<?> s3 = new GenericContainer<>("adobe/s3mock:5.2.3")
			.withEnv("COM_ADOBE_TESTING_S3MOCK_STORE_INITIAL_BUCKETS", BUCKET).withExposedPorts(9090)
			.waitingFor(Wait.forLogMessage(".*Started S3MockApplication.*", 1));

	@DynamicPropertySource
	static void s3Properties(DynamicPropertyRegistry registry) {
		registry.add("spring.cloud.aws.s3.endpoint", () -> "http://" + s3.getHost() + ":" + s3.getMappedPort(9090));
		registry.add("spring.cloud.aws.s3.path-style-access-enabled", () -> "true");
		registry.add("spring.cloud.aws.credentials.access-key", () -> "test");
		registry.add("spring.cloud.aws.credentials.secret-key", () -> "test");
		registry.add("app.s3.bucket", () -> BUCKET);
	}

	@LocalServerPort
	private int port;

	/** Client for the app under its context path. */
	private RestTestClient app;

	/** Client for absolute URLs (the server root, signed S3 URLs). */
	private RestTestClient raw;

	@BeforeEach
	void setUp() {
		app = RestTestClient.bindToServer().baseUrl("http://localhost:" + port + CONTEXT_PATH).build();
		raw = RestTestClient.bindToServer().build();
	}

	private static MultiValueMap<String, org.springframework.http.HttpEntity<?>> customerForm(String lastName,
			byte[] photo) {
		MultipartBodyBuilder form = new MultipartBodyBuilder();
		form.part("firstName", "Ada");
		form.part("lastName", lastName);
		form.part("dateOfBirth", "1815-12-10");
		form.part("street", "12 St James Sq");
		form.part("town", "London");
		form.part("county", "Middlesex");
		form.part("postcode", "SW1Y4JH");
		form.part("image", new ByteArrayResource(photo) {
			@Override
			public String getFilename() {
				return "photo.png";
			}
		}).contentType(MediaType.IMAGE_PNG);
		return form.build();
	}

	private Map<String, Object> create(String lastName, byte[] photo) {
		return app.post().uri("/customers").contentType(MediaType.MULTIPART_FORM_DATA)
				.body(customerForm(lastName, photo)).exchange().expectStatus().isOk().expectBody(JSON).returnResult()
				.getResponseBody();
	}

	@Test
	void customerLifecycleIncludingPhotoInS3() {
		byte[] photo = {(byte) 0x89, 'P', 'N', 'G', 1, 2, 3};
		Map<String, Object> created = create("Lovelace", photo);
		Object id = created.get("id");
		assertThat(created).containsEntry("dateOfBirth", "1815-12-10").containsEntry("lastName", "Lovelace");

		app.get().uri("/customers/{id}", id).exchange().expectStatus().isOk().expectBody()
				.jsonPath("$.address.postcode").isEqualTo("SW1Y4JH");
		app.get().uri("/customers").exchange().expectStatus().isOk().expectBody()
				.jsonPath("$[?(@.id == %s)].lastName".formatted(id)).isEqualTo("Lovelace");

		@SuppressWarnings("unchecked")
		String signedUrl = ((Map<String, String>) created.get("customerImage")).get("url");
		raw.get().uri(signedUrl).exchange().expectStatus().isOk().expectBody(byte[].class).isEqualTo(photo);

		app.delete().uri("/customers/{id}", id).exchange().expectStatus().isNoContent();
		app.get().uri("/customers/{id}", id).exchange().expectStatus().isNotFound();
		raw.get().uri(signedUrl).exchange().expectStatus().isNotFound();
	}

	@Test
	void acceptsPhotosUpToTenMegabytes() {
		Map<String, Object> created = create("LargePhoto", new byte[3 * 1024 * 1024]);
		assertThat(created).containsKey("id");
	}

	@Test
	void rejectsPhotosOverTenMegabytes() {
		// Tomcat answers 413 before reading the whole upload; the JDK client reads that early response, as browsers do.
		RestTestClient jdkClient = RestTestClient.bindToServer(new JdkClientHttpRequestFactory())
				.baseUrl("http://localhost:" + port + CONTEXT_PATH).build();
		jdkClient.post().uri("/customers").contentType(MediaType.MULTIPART_FORM_DATA)
				.body(customerForm("TooLarge", new byte[10 * 1024 * 1024 + 300 * 1024])).exchange().expectStatus()
				.isEqualTo(HttpStatus.CONTENT_TOO_LARGE);
	}

	@Test
	void returnsProperClientErrorStatuses() {
		app.get().uri("/customers/abc").exchange().expectStatus().isBadRequest();
		app.get().uri("/customers/999999").exchange().expectStatus().isNotFound();
		app.delete().uri("/customers/999999").exchange().expectStatus().isNoContent();
		app.put().uri("/customers/1").exchange().expectStatus().isEqualTo(HttpStatus.METHOD_NOT_ALLOWED);

		MultipartBodyBuilder noPhoto = new MultipartBodyBuilder();
		noPhoto.part("firstName", "Ada");
		app.post().uri("/customers").contentType(MediaType.MULTIPART_FORM_DATA).body(noPhoto.build()).exchange()
				.expectStatus().isBadRequest();
	}

	@Test
	void servesOnlyUnderContextPath() {
		raw.get().uri("http://localhost:" + port + "/customers").exchange().expectStatus().isNotFound();
	}

	@Test
	void reportsHealthy() {
		app.get().uri("/actuator/health").exchange().expectStatus().isOk().expectBody(JSON)
				.value(health -> assertThat(health).containsEntry("status", "UP"));
	}

	@Test
	void servesAngularFrontEnd() {
		assumeTrue(new ClassPathResource("static/index.html").exists(),
				"front end not built (run through Maven, not the IDE)");

		app.get().uri("/").exchange().expectStatus().isOk().expectBody(String.class)
				.value(html -> assertThat(html).contains("<app-root").contains("<base href=\"/spring-boot-aws/\">"));
	}
}
