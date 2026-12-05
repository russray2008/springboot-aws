package com.home.aws.rest.boot.service;

import java.io.InputStream;
import java.net.URI;
import java.time.Duration;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.mock.web.MockMultipartFile;

import com.home.aws.rest.boot.exception.FileArchiveServiceException;
import com.home.aws.rest.boot.model.CustomerImage;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import io.awspring.cloud.s3.ObjectMetadata;
import io.awspring.cloud.s3.S3Exception;
import io.awspring.cloud.s3.S3Template;

class FileArchiveServiceTest {

	private static final String BUCKET = "test-bucket";

	private final MockMultipartFile photo = new MockMultipartFile("image", "ada.png", "image/png", new byte[]{1, 2, 3});

	private S3Template s3;

	private FileArchiveService service;

	@BeforeEach
	void setUp() {
		s3 = mock(S3Template.class);
		service = new FileArchiveService(s3, BUCKET);
	}

	@Test
	void uploadsPhotoAndReturnsSevenDaySignedUrl() throws Exception {
		when(s3.createSignedGetURL(eq(BUCKET), anyString(), eq(Duration.ofDays(7))))
				.thenReturn(URI.create("http://signed/ada.png").toURL());

		CustomerImage image = service.saveFileToS3(photo);

		ArgumentCaptor<String> key = ArgumentCaptor.forClass(String.class);
		verify(s3).upload(eq(BUCKET), key.capture(), any(InputStream.class), any(ObjectMetadata.class));
		assertThat(key.getValue()).matches("\\d+_ada\\.png");
		assertThat(image.getKey()).isEqualTo(key.getValue());
		assertThat(image.getUrl()).isEqualTo("http://signed/ada.png");
	}

	@Test
	void wrapsUploadFailures() {
		S3Exception cause = new S3Exception("bucket missing", new RuntimeException());
		when(s3.upload(eq(BUCKET), anyString(), any(InputStream.class), any(ObjectMetadata.class))).thenThrow(cause);

		assertThatThrownBy(() -> service.saveFileToS3(photo)).isInstanceOf(FileArchiveServiceException.class)
				.hasCause(cause);
	}

	@Test
	void deletesPhotoByKey() {
		service.deleteImageFromS3(new CustomerImage("1_ada.png", "http://signed/ada.png"));

		verify(s3).deleteObject(BUCKET, "1_ada.png");
	}
}
