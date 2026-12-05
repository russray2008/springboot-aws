import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CustomerService } from '../customer.service';

/** Same limit as spring.servlet.multipart.max-file-size on the server. */
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

@Component({
  selector: 'app-customer-create',
  imports: [ReactiveFormsModule],
  templateUrl: './customer-create.html',
})
export class CustomerCreate {
  private readonly customers = inject(CustomerService);
  private readonly router = inject(Router);

  protected readonly form = inject(NonNullableFormBuilder).group({
    firstName: ['', [Validators.required, Validators.maxLength(30)]],
    lastName: ['', [Validators.required, Validators.maxLength(30)]],
    dateOfBirth: ['', Validators.required],
    street: ['', [Validators.required, Validators.maxLength(40)]],
    town: ['', [Validators.required, Validators.maxLength(40)]],
    county: ['', [Validators.required, Validators.maxLength(40)]],
    postcode: ['', [Validators.required, Validators.maxLength(40)]],
  });

  protected readonly image = signal<File | null>(null);
  protected readonly imageTooLarge = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  protected onImageSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0] ?? null;
    this.imageTooLarge.set(!!file && file.size > MAX_IMAGE_BYTES);
    this.image.set(this.imageTooLarge() ? null : file);
  }

  protected save(): void {
    const image = this.image();
    if (this.form.invalid || !image) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    this.customers.create({ ...this.form.getRawValue(), image }).subscribe({
      next: (saved) => this.router.navigate(['/view-customer', saved.id]),
      error: () => {
        this.saving.set(false);
        this.error.set('The customer could not be saved. Please try again.');
      },
    });
  }

  protected invalid(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }
}
