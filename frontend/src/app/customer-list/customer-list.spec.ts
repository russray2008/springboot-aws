import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { Customer, CustomerService } from '../customer.service';
import { ada } from '../../testing/fixtures';
import { CustomerList } from './customer-list';

const names = [
  'Grace Hopper',
  'Alan Turing',
  'Katherine Johnson',
  'Edsger Dijkstra',
  'Barbara Liskov',
  'Ada Lovelace',
];
const customers: Customer[] = names.map((name, i) => {
  const [firstName, lastName] = name.split(' ');
  return { ...ada, id: i + 1, firstName, lastName };
});

describe('CustomerList', () => {
  let fixture: ComponentFixture<CustomerList>;
  let element: HTMLElement;
  let remove: ReturnType<typeof vi.fn<(id: number) => Observable<void>>>;

  async function render(list: Observable<Customer[]>): Promise<void> {
    remove = vi.fn();
    await TestBed.configureTestingModule({
      imports: [CustomerList],
      providers: [
        provideRouter([]),
        { provide: CustomerService, useValue: { list: () => list, delete: remove } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(CustomerList);
    element = fixture.nativeElement;
    await fixture.whenStable();
  }

  const rows = () =>
    [...element.querySelectorAll('tbody tr')].map((row) =>
      row.querySelectorAll('td')[1]?.textContent?.trim(),
    );
  const pageButtons = () => [...element.querySelectorAll<HTMLButtonElement>('.page-link')];

  async function search(text: string): Promise<void> {
    const input = element.querySelector<HTMLInputElement>('#search')!;
    input.value = text;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  it('shows five customers per page and pages through the rest', async () => {
    await render(of(customers));
    expect(rows()).toEqual(['Hopper', 'Turing', 'Johnson', 'Dijkstra', 'Liskov']);
    expect(pageButtons().map((b) => b.textContent?.trim())).toEqual(['«', '1', '2', '»']);

    pageButtons()[3].click(); // »
    await fixture.whenStable();
    expect(rows()).toEqual(['Lovelace']);

    pageButtons()[0].click(); // «
    await fixture.whenStable();
    expect(rows()[0]).toBe('Hopper');
  });

  it('filters by first or last name, case-insensitively, and returns to page 1', async () => {
    await render(of(customers));
    pageButtons()[2].click(); // page 2
    await fixture.whenStable();

    await search('LOVE');
    expect(rows()).toEqual(['Lovelace']);
    expect(element.querySelector('.pagination')).toBeNull();

    await search('grace');
    expect(rows()).toEqual(['Hopper']);

    await search('nobody');
    expect(element.querySelector('tbody td[colspan]')?.textContent).toContain(
      'No customers match your search.',
    );
  });

  it('says when there are no customers', async () => {
    await render(of([]));
    expect(element.querySelector('tbody td[colspan]')?.textContent).toContain('No customers yet.');
  });

  it('removes a deleted customer from the table', async () => {
    await render(of(customers));
    remove.mockReturnValue(of(undefined));

    element.querySelector<HTMLButtonElement>('button[title="Delete Customer"]')!.click();
    await fixture.whenStable();

    expect(remove).toHaveBeenCalledWith(1);
    expect(rows()).not.toContain('Hopper');
    expect(rows()).toContain('Lovelace');
  });

  it('keeps the customer and shows an error when deleting fails', async () => {
    await render(of(customers));
    remove.mockReturnValue(throwError(() => new Error('500')));

    element.querySelector<HTMLButtonElement>('button[title="Delete Customer"]')!.click();
    await fixture.whenStable();

    expect(rows()).toContain('Hopper');
    expect(element.querySelector('.alert-danger')?.textContent).toContain(
      'Grace Hopper could not be deleted.',
    );
  });

  it('shows an error when the list cannot be loaded', async () => {
    await render(throwError(() => new Error('500')));
    expect(element.querySelector('.alert-danger')?.textContent).toContain('could not be loaded');
  });
});
