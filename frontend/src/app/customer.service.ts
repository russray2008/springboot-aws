import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface Address {
  street: string;
  town: string;
  county: string;
  postcode: string;
}

export interface CustomerImage {
  key: string;
  url: string;
}

export interface Customer {
  id: number;
  firstName: string;
  lastName: string;
  /** ISO date, e.g. 1815-12-10 */
  dateOfBirth: string;
  customerImage: CustomerImage;
  address: Address;
}

export interface NewCustomer {
  firstName: string;
  lastName: string;
  /** ISO date from an <input type="date">, e.g. 1815-12-10 */
  dateOfBirth: string;
  street: string;
  town: string;
  county: string;
  postcode: string;
  image: File;
}

/** Calls the Spring Boot REST API. URLs are relative to the page's base href (/spring-boot-aws/). */
@Injectable({ providedIn: 'root' })
export class CustomerService {
  private readonly http = inject(HttpClient);

  list(): Observable<Customer[]> {
    return this.http.get<Customer[]>('customers');
  }

  get(id: number): Observable<Customer> {
    return this.http.get<Customer>(`customers/${id}`);
  }

  create(customer: NewCustomer): Observable<Customer> {
    const form = new FormData();
    for (const [name, value] of Object.entries(customer)) {
      form.append(name, value);
    }
    return this.http.post<Customer>('customers', form);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`customers/${id}`);
  }
}
