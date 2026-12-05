import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'home',
    title: 'Spring Boot AWS Demo',
    loadComponent: () => import('./home/home').then((m) => m.Home),
  },
  {
    path: 'create-customer',
    title: 'Create Customer',
    loadComponent: () => import('./customer-create/customer-create').then((m) => m.CustomerCreate),
  },
  {
    path: 'view-customer/:customerId',
    title: 'View Customer',
    loadComponent: () => import('./customer-view/customer-view').then((m) => m.CustomerView),
  },
  {
    path: 'view-all-customers',
    title: 'All Customers',
    loadComponent: () => import('./customer-list/customer-list').then((m) => m.CustomerList),
  },
  { path: '**', redirectTo: 'home' },
];
