import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Customer, CustomerService } from '../customer.service';

const PAGE_SIZE = 5;

@Component({
  selector: 'app-customer-list',
  imports: [DatePipe, RouterLink],
  templateUrl: './customer-list.html',
})
export class CustomerList implements OnInit {
  private readonly customers = inject(CustomerService);

  protected readonly all = signal<Customer[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly searchText = signal('');
  protected readonly page = signal(1);
  protected readonly deletingId = signal<number | null>(null);

  /** Customers whose first or last name contains the search text (case-insensitive). */
  protected readonly matches = computed(() => {
    const term = this.searchText().trim().toLowerCase();
    return term
      ? this.all().filter((c) => `${c.firstName} ${c.lastName}`.toLowerCase().includes(term))
      : this.all();
  });

  protected readonly pageCount = computed(() =>
    Math.max(1, Math.ceil(this.matches().length / PAGE_SIZE)),
  );
  protected readonly pages = computed(() =>
    Array.from({ length: this.pageCount() }, (_, i) => i + 1),
  );
  protected readonly visible = computed(() => {
    const page = Math.min(this.page(), this.pageCount());
    return this.matches().slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  });

  ngOnInit(): void {
    this.customers.list().subscribe({
      next: (customers) => {
        this.all.set(customers);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('The customers could not be loaded.');
        this.loading.set(false);
      },
    });
  }

  protected search(text: string): void {
    this.searchText.set(text);
    this.page.set(1);
  }

  protected delete(customer: Customer): void {
    this.deletingId.set(customer.id);
    this.customers.delete(customer.id).subscribe({
      next: () => {
        this.all.update((list) => list.filter((c) => c.id !== customer.id));
        this.deletingId.set(null);
      },
      error: () => {
        this.deletingId.set(null);
        this.error.set(`${customer.firstName} ${customer.lastName} could not be deleted.`);
      },
    });
  }
}
