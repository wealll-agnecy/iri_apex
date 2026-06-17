import { test, expect } from '@playwright/test';


test('IRI Apex Landing Page loads', async ({ page }) => {

    await page.goto('http://localhost:3000');


    await expect(page).toHaveTitle(/IRI/i);


});