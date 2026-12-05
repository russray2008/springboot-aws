package com.home.aws.rest.boot.repository;

import java.util.List;

import org.springframework.data.repository.ListCrudRepository;

import com.home.aws.rest.boot.model.Customer;

public interface CustomerRepository extends ListCrudRepository<Customer, Long> {

	public List<Customer> findByFirstName(String firstName);
}
