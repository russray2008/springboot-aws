package com.home.aws.rest.boot.controller;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;
import org.springframework.web.multipart.MultipartFile;

import com.home.aws.rest.boot.exception.FileArchiveServiceException;
import com.home.aws.rest.boot.model.Address;
import com.home.aws.rest.boot.model.Customer;
import com.home.aws.rest.boot.model.CustomerImage;
import com.home.aws.rest.boot.repository.CustomerRepository;
import com.home.aws.rest.boot.service.FileArchiveService;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;

@WebMvcTest(CustomerController.class)
class CustomerControllerTest {

	private static final CustomerImage IMAGE = new CustomerImage("1_ada.png", "http://images/ada.png");

	@Autowired
	private MockMvcTester mvc;

	@MockitoBean
	private CustomerRepository repository;

	@MockitoBean
	private FileArchiveService fileArchiveService;

	private static Customer ada() {
		return new Customer("Ada", "Lovelace", LocalDate.of(1815, 12, 10), IMAGE,
				new Address("12 St James Sq", "London", "Middlesex", "SW1Y4JH"));
	}

	private static MockMultipartHttpServletRequestBuilder createRequest() {
		return createRequest("1815-12-10");
	}

	private static MockMultipartHttpServletRequestBuilder createRequest(String dateOfBirth) {
		return multipart("/customers").file(new MockMultipartFile("image", "ada.png", "image/png", new byte[]{1, 2, 3}))
				.param("firstName", "Ada").param("lastName", "Lovelace").param("dateOfBirth", dateOfBirth)
				.param("street", "12 St James Sq").param("town", "London").param("county", "Middlesex")
				.param("postcode", "SW1Y4JH");
	}

	@Test
	void createsCustomerWithPhoto() {
		when(fileArchiveService.saveFileToS3(any(MultipartFile.class))).thenReturn(IMAGE);
		when(repository.save(any(Customer.class))).thenAnswer(invocation -> invocation.getArgument(0));

		assertThat(mvc.perform(createRequest())).hasStatusOk().bodyJson().isLenientlyEqualTo("""
				{"firstName":"Ada","lastName":"Lovelace","dateOfBirth":"1815-12-10",
				 "customerImage":{"key":"1_ada.png","url":"http://images/ada.png"},
				 "address":{"street":"12 St James Sq","town":"London","county":"Middlesex","postcode":"SW1Y4JH"}}
				""");

		ArgumentCaptor<Customer> saved = ArgumentCaptor.forClass(Customer.class);
		verify(repository).save(saved.capture());
		assertThat(saved.getValue().getDateOfBirth()).isEqualTo(LocalDate.of(1815, 12, 10));
		assertThat(saved.getValue().getCustomerImage()).isSameAs(IMAGE);
	}

	@Test
	void rejectsCreateWithoutPhoto() {
		assertThat(mvc.post().uri("/customers").param("firstName", "Ada")).hasStatus(HttpStatus.BAD_REQUEST);
		verifyNoInteractions(fileArchiveService, repository);
	}

	@Test
	void rejectsInvalidDateOfBirth() {
		assertThat(mvc.perform(createRequest("10/12/1815"))).hasStatus(HttpStatus.BAD_REQUEST);
		verifyNoInteractions(fileArchiveService, repository);
	}

	@Test
	void reportsServerErrorWhenS3UploadFails() {
		when(fileArchiveService.saveFileToS3(any(MultipartFile.class)))
				.thenThrow(new FileArchiveServiceException("S3 down", new RuntimeException()));

		assertThat(mvc.perform(createRequest())).hasStatus(HttpStatus.INTERNAL_SERVER_ERROR);
		verify(repository, never()).save(any());
	}

	@Test
	void getsCustomer() {
		when(repository.findById(1L)).thenReturn(Optional.of(ada()));

		assertThat(mvc.get().uri("/customers/1")).hasStatusOk().bodyJson().extractingPath("$.lastName")
				.isEqualTo("Lovelace");
	}

	@Test
	void unknownCustomerIsNotFound() {
		when(repository.findById(99L)).thenReturn(Optional.empty());

		assertThat(mvc.get().uri("/customers/99")).hasStatus(HttpStatus.NOT_FOUND);
	}

	@Test
	void nonNumericIdIsBadRequest() {
		assertThat(mvc.get().uri("/customers/abc")).hasStatus(HttpStatus.BAD_REQUEST);
		verifyNoInteractions(repository);
	}

	@Test
	void listsCustomers() {
		when(repository.findAll()).thenReturn(List.of(ada(), ada()));

		assertThat(mvc.get().uri("/customers")).hasStatusOk().bodyJson().extractingPath("$.length()").isEqualTo(2);
	}

	@Test
	void deletesCustomerAndPhoto() {
		Customer customer = ada();
		when(repository.findById(1L)).thenReturn(Optional.of(customer));

		assertThat(mvc.delete().uri("/customers/1")).hasStatus(HttpStatus.NO_CONTENT);
		verify(fileArchiveService).deleteImageFromS3(IMAGE);
		verify(repository).delete(customer);
	}

	@Test
	void deletingUnknownCustomerStillSucceeds() {
		when(repository.findById(99L)).thenReturn(Optional.empty());

		assertThat(mvc.delete().uri("/customers/99")).hasStatus(HttpStatus.NO_CONTENT);
		verifyNoInteractions(fileArchiveService);
		verify(repository, never()).delete(any());
	}
}
