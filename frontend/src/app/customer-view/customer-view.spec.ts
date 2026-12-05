import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { Customer, CustomerService } from '../customer.service';
import { ada } from '../../testing/fixtures';
import { CustomerView } from './customer-view';

describe('CustomerView', () => {
  async function render(response: Observable<Customer>): Promise<HTMLElement> {
    const get = vi.fn().mockReturnValue(response);
    await TestBed.configureTestingModule({
      imports: [CustomerView],
      providers: [{ provide: CustomerService, useValue: { get } }],
    }).compileComponents();
    const fixture = TestBed.createComponent(CustomerView);
    fixture.componentRef.setInput('customerId', '1');
    await fixture.whenStable();
    expect(get).toHaveBeenCalledWith(1);
    return fixture.nativeElement;
  }

  it('shows the customer, their address and photo', async () => {
    const element = await render(of(ada));
    const values = [...element.querySelectorAll('dd')].map((dd) => dd.textContent?.trim());

    expect(values).toEqual([
      'Ada',
      'Lovelace',
      '10-12-1815',
      '',
      '12 St James Sq',
      'London',
      'Middlesex',
      'SW1Y4JH',
    ]);
    expect(element.querySelector('img')?.getAttribute('src')).toBe(ada.customerImage.url);
  });

  it('says when the customer does not exist', async () => {
    const element = await render(throwError(() => new HttpErrorResponse({ status: 404 })));
    expect(element.querySelector('.alert')?.textContent).toContain('Customer not found.');
  });

  it('reports other load failures', async () => {
    const element = await render(throwError(() => new HttpErrorResponse({ status: 500 })));
    expect(element.querySelector('.alert')?.textContent).toContain('could not be loaded');
  });
});
