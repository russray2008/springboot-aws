import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { Customer, CustomerService, NewCustomer } from '../customer.service';
import { ada } from '../../testing/fixtures';
import { CustomerCreate } from './customer-create';

describe('CustomerCreate', () => {
  let fixture: ComponentFixture<CustomerCreate>;
  let element: HTMLElement;
  let create: ReturnType<typeof vi.fn<(c: NewCustomer) => Observable<Customer>>>;
  let navigate: ReturnType<typeof vi.fn>;

  const image = new File(['png'], 'ada.png', { type: 'image/png' });

  function type(id: string, value: string): void {
    const input = element.querySelector<HTMLInputElement>(`#${id}`)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  function chooseImage(file: File | null): void {
    const input = element.querySelector<HTMLInputElement>('#image')!;
    Object.defineProperty(input, 'files', { value: file ? [file] : [], configurable: true });
    input.dispatchEvent(new Event('change'));
  }

  function fillValidForm(): void {
    type('firstName', 'Ada');
    type('lastName', 'Lovelace');
    type('dateOfBirth', '1815-12-10');
    type('street', '12 St James Sq');
    type('town', 'London');
    type('county', 'Middlesex');
    type('postcode', 'SW1Y4JH');
    chooseImage(image);
  }

  async function submit(): Promise<void> {
    element.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    create = vi.fn();
    navigate = vi.fn().mockResolvedValue(true);
    await TestBed.configureTestingModule({
      imports: [CustomerCreate],
      providers: [
        { provide: CustomerService, useValue: { create } },
        { provide: Router, useValue: { navigate } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(CustomerCreate);
    element = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('does not submit an incomplete form and marks every missing field', async () => {
    await submit();

    expect(create).not.toHaveBeenCalled();
    expect(element.querySelectorAll('.is-invalid').length).toBe(8);
  });

  it('requires an image even when every text field is filled', async () => {
    fillValidForm();
    chooseImage(null);
    await submit();

    expect(create).not.toHaveBeenCalled();
    expect(element.querySelector('#image')?.classList).toContain('is-invalid');
  });

  it('rejects a photo over 10 MB before uploading it', async () => {
    fillValidForm();
    chooseImage(new File([new Uint8Array(10 * 1024 * 1024 + 1)], 'big.png', { type: 'image/png' }));
    await fixture.whenStable();
    expect(element.querySelector('.invalid-feedback')?.textContent).toContain('10 MB or smaller');

    await submit();
    expect(create).not.toHaveBeenCalled();
  });

  it('saves the customer and opens their page', async () => {
    create.mockReturnValue(of(ada));
    fillValidForm();
    await submit();

    expect(create).toHaveBeenCalledWith({
      firstName: 'Ada',
      lastName: 'Lovelace',
      dateOfBirth: '1815-12-10',
      street: '12 St James Sq',
      town: 'London',
      county: 'Middlesex',
      postcode: 'SW1Y4JH',
      image,
    });
    expect(navigate).toHaveBeenCalledWith(['/view-customer', 1]);
  });

  it('shows an error and re-enables Save when saving fails', async () => {
    create.mockReturnValue(throwError(() => new Error('500')));
    fillValidForm();
    await submit();

    expect(element.querySelector('.alert-danger')?.textContent).toContain('could not be saved');
    expect(element.querySelector<HTMLButtonElement>('button[type=submit]')!.disabled).toBe(false);
    expect(navigate).not.toHaveBeenCalled();
  });
});
