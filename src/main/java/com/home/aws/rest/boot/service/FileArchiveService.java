package com.home.aws.rest.boot.service;
import java.io.InputStream;
import java.net.URL;
import java.time.Duration;
import java.time.Instant;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.home.aws.rest.boot.exception.FileArchiveServiceException;
import com.home.aws.rest.boot.model.CustomerImage;

import io.awspring.cloud.s3.ObjectMetadata;
import io.awspring.cloud.s3.S3Template;

@Service
public class FileArchiveService {

	private final S3Template s3Template;

	private final String bucketName;

	public FileArchiveService(S3Template s3Template,
			@Value("${app.s3.bucket:russray2008-java-aws-demo}") String bucketName) {
		this.s3Template = s3Template;
		this.bucketName = bucketName;
	}

	/**
	 * Saves an image to S3.
	 *
	 * @param multipartFile the uploaded image
	 * @return the S3 key and a signed URL for reading the image, valid for seven days
	 * @throws FileArchiveServiceException if the upload fails
	 */
	public CustomerImage saveFileToS3(MultipartFile multipartFile) throws FileArchiveServiceException {

		try (InputStream in = multipartFile.getInputStream()) {
			String key = Instant.now().getEpochSecond() + "_" + multipartFile.getOriginalFilename();

			/* save file */
			s3Template.upload(bucketName, key, in,
					ObjectMetadata.builder().contentType(multipartFile.getContentType()).build());

			/* get signed URL (valid for seven days, the longest S3 allows) */
			URL signedUrl = s3Template.createSignedGetURL(bucketName, key, Duration.ofDays(7));

			return new CustomerImage(key, signedUrl.toString());
		} catch (Exception ex) {
			throw new FileArchiveServiceException("An error occurred saving file to S3", ex);
		}
	}

	/**
	 * Deletes an image from S3.
	 *
	 * @param customerImage the image to delete
	 */
	public void deleteImageFromS3(CustomerImage customerImage) {
		s3Template.deleteObject(bucketName, customerImage.getKey());
	}
}
