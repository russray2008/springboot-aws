import { expect, test } from '@playwright/test';
import path from 'node:path';

// Playwright runs from the frontend folder.
const photo = path.resolve('public/spring-cloud-aws-logo.png');

test('create, find, view and delete a customer', async ({ page }) => {
  // A unique surname keeps runs independent of existing data.
  const lastName = `Hamilton${Date.now()}`;

  await page.goto('#/create-customer');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('.is-invalid')).toHaveCount(8);

  await page.getByLabel('First name').fill('Margaret');
  await page.getByLabel('Last name').fill(lastName);
  await page.getByLabel('Date of Birth').fill('1936-08-17');
  await page.getByLabel('Image').setInputFiles(photo);
  await page.getByLabel('Street').fill('1 Main St');
  await page.getByLabel('Town').fill('Paoli');
  await page.getByLabel('County').fill('Orange');
  await page.getByLabel('Postcode').fill('47454');
  await page.getByRole('button', { name: 'Save' }).click();

  await expect(page).toHaveURL(/#\/view-customer\/\d+$/);
  await expect(page.getByRole('definition').filter({ hasText: lastName })).toBeVisible();
  await expect(page.getByRole('definition').filter({ hasText: '17-08-1936' })).toBeVisible();
  const photoLoaded = await page
    .getByRole('img', { name: 'Margaret' })
    .evaluate((img: HTMLImageElement) => img.decode().then(() => img.naturalWidth > 0));
  expect(photoLoaded).toBe(true);

  await page.getByTitle('View All Customers').click();
  await page.getByLabel('Search').fill(lastName.toLowerCase());
  const row = page.getByRole('row').filter({ hasText: lastName });
  await expect(row).toHaveCount(1);

  await row.getByRole('button', { name: 'Delete' }).click();
  await expect(row).toHaveCount(0);
  await expect(page.getByText('No customers match your search.')).toBeVisible();

  await page.reload();
  await page.getByLabel('Search').fill(lastName);
  await expect(page.getByRole('row').filter({ hasText: lastName })).toHaveCount(0);
});

test('unknown customer shows a message', async ({ page }) => {
  await page.goto('#/view-customer/999999999');
  await expect(page.getByText('Customer not found.')).toBeVisible();
});
