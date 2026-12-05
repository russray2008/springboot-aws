package com.home.aws.rest.boot.controller;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.home.aws.rest.boot.exception.CustomerNotFoundException;
import com.home.aws.rest.boot.model.Address;
import com.home.aws.rest.boot.model.Customer;
import com.home.aws.rest.boot.model.CustomerImage;
import com.home.aws.rest.boot.repository.CustomerRepository;
import com.home.aws.rest.boot.service.FileArchiveService;

@RestController
public class CustomerController {

	private final CustomerRepository customerRepository;

	private final FileArchiveService fileArchiveService;

	public CustomerController(CustomerRepository customerRepository, FileArchiveService fileArchiveService) {
		this.customerRepository = customerRepository;
		this.fileArchiveService = fileArchiveService;
	}

	/**
	 * Creates a customer, storing their photo in S3.
	 *
	 * @return the saved customer, including its id and a signed URL for the photo
	 */
	@PostMapping("/customers")
	public Customer createCustomer(@RequestParam String firstName, @RequestParam String lastName,
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateOfBirth,
			@RequestParam String street, @RequestParam String town, @RequestParam String county,
			@RequestParam String postcode, @RequestParam MultipartFile image) {

		CustomerImage customerImage = fileArchiveService.saveFileToS3(image);
		Customer customer = new Customer(firstName, lastName, dateOfBirth, customerImage,
				new Address(street, town, county, postcode));
		return customerRepository.save(customer);
	}

	/**
	 * Gets a customer by id.
	 *
	 * @param customerId the customer id
	 * @return the customer
	 * @throws CustomerNotFoundException (HTTP 404) if there is no such customer
	 */
	@GetMapping("/customers/{customerId}")
	public Customer getCustomer(@PathVariable long customerId) {
		return customerRepository.findById(customerId).orElseThrow(CustomerNotFoundException::new);
	}

	/**
	 * Gets all customers.
	 *
	 * @return the customers
	 */
	@GetMapping("/customers")
	public List<Customer> getCustomers() {
		return customerRepository.findAll();
	}

	/**
	 * Deletes the customer and their photo if they exist. Returns HTTP 204 either way.
	 *
	 * @param customerId the customer id
	 */
	@DeleteMapping("/customers/{customerId}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void removeCustomer(@PathVariable long customerId) {
		customerRepository.findById(customerId).ifPresent(customer -> {
			fileArchiveService.deleteImageFromS3(customer.getCustomerImage());
			customerRepository.delete(customer);
		});
	}
}
