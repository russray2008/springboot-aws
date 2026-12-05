import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  template: `
    <div class="p-5 mb-4 bg-body-tertiary rounded-3">
      <h2>Spring Boot - AWS Relational Database Service &amp; S3 Storage Demo</h2>
      <p class="mt-3 mb-0">
        This simple demo app uses Spring Boot, Angular and Amazon Web Services. AWS Relational
        Database Service and S3 storage are used to store and retrieve simple customer data. Get
        started by
        <a routerLink="/create-customer">creating</a> a new customer.
      </p>
    </div>
  `,
})
export class Home {}
