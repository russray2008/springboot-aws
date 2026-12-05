import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Customer, CustomerService, NewCustomer } from './customer.service';
import { ada } from '../testing/fixtures';

describe('CustomerService', () => {
  let service: CustomerService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CustomerService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lists customers', () => {
    let result: Customer[] | undefined;
    service.list().subscribe((customers) => (result = customers));

    const req = http.expectOne('customers');
    expect(req.request.method).toBe('GET');
    req.flush([ada]);
    expect(result).toEqual([ada]);
  });

  it('gets one customer by id', () => {
    let result: Customer | undefined;
    service.get(1).subscribe((customer) => (result = customer));

    http.expectOne({ method: 'GET', url: 'customers/1' }).flush(ada);
    expect(result).toEqual(ada);
  });

  it('creates a customer as a multipart form including the image', () => {
    const image = new File(['png'], 'ada.png', { type: 'image/png' });
    const customer: NewCustomer = {
      firstName: 'Ada',
      lastName: 'Lovelace',
      dateOfBirth: '1815-12-10',
      street: '12 St James Sq',
      town: 'London',
      county: 'Middlesex',
      postcode: 'SW1Y4JH',
      image,
    };
    service.create(customer).subscribe();

    const req = http.expectOne({ method: 'POST', url: 'customers' });
    const body = req.request.body as FormData;
    expect(body).toBeInstanceOf(FormData);
    expect(body.get('firstName')).toBe('Ada');
    expect(body.get('dateOfBirth')).toBe('1815-12-10');
    expect(body.get('postcode')).toBe('SW1Y4JH');
    expect((body.get('image') as File).name).toBe('ada.png');
    req.flush(ada);
  });

  it('deletes a customer', () => {
    let done = false;
    service.delete(1).subscribe(() => (done = true));

    http
      .expectOne({ method: 'DELETE', url: 'customers/1' })
      .flush(null, { status: 204, statusText: 'No Content' });
    expect(done).toBe(true);
  });
});
