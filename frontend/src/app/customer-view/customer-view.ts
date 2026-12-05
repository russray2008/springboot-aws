import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, input, numberAttribute, signal } from '@angular/core';
import { Customer, CustomerService } from '../customer.service';

@Component({
  selector: 'app-customer-view',
  imports: [DatePipe],
  templateUrl: './customer-view.html',
})
export class CustomerView implements OnInit {
  private readonly customers = inject(CustomerService);

  /** Bound from the :customerId route parameter. */
  readonly customerId = input.required({ transform: numberAttribute });

  protected readonly customer = signal<Customer | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.customers.get(this.customerId()).subscribe({
      next: (customer) => {
        this.customer.set(customer);
        this.loading.set(false);
      },
      error: (response) => {
        this.error.set(
          response.status === 404 ? 'Customer not found.' : 'The customer could not be loaded.',
        );
        this.loading.set(false);
      },
    });
  }
}
