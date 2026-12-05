import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('shows the brand and both navigation links', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('.navbar-brand')?.textContent).toContain('Spring Boot AWS Demo');
    const links = [...element.querySelectorAll('a.nav-link')].map((a) => a.getAttribute('title'));
    expect(links).toEqual(['Create New Customer', 'View All Customers']);
  });
});
