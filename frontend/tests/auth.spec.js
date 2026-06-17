import { test, expect } from '@playwright/test';


test('Admin login test', async ({ page }) => {


    await page.goto('http://localhost:3000/login');


    await page.fill(
        'input[placeholder*="email"]',
        'admin@growthu.com'
    );


    await page.fill(
        'input[type="password"]',
        'GrowthUtsav2026'
    );


    await page.click(
        'button[type="submit"]'
    );


    await expect(page).toHaveURL(/dashboard/);


});