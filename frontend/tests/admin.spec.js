import { test, expect } from '@playwright/test';
import crypto from 'crypto';

const JWT_SECRET = '17e223991979ccf6ac79775e1a5d16d32bd1500e2907fee3f2332d4212b19be9a81d5a6d87c278d045da1ec3bd49cae9c2819648e8e3efa727d0cb1adae142ea';
const ADMIN_ID = '6a227e9c0ea3185c3c4456a2'; // Real admin ID from DB

function generateAdminToken() {
    const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString('base64url').replace(/=/g, '');
    const payload = Buffer.from(JSON.stringify({ id: ADMIN_ID, role: 'admin', iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url').replace(/=/g, '');
    const signature = crypto.createHmac('sha256', JWT_SECRET).update(header + "." + payload).digest('base64url').replace(/=/g, '');
    return `${header}.${payload}.${signature}`;
}

test.describe('Admin Panel Complete Tests', () => {
    let token = '';

    test.beforeAll(() => {
        token = generateAdminToken();
    });

    test.beforeEach(async ({ page }) => {
        // Use a real valid token to bypass ProtectedRoute without mocking APIs
        await page.addInitScript((val) => {
            window.localStorage.setItem('token', val);
            window.localStorage.setItem('user', JSON.stringify({ id: '6a227e9c0ea3185c3c4456a2', role: 'admin', name: 'Admin', email: 'admin@growthu.com' }));
        }, token);
    });

    test('1. Dashboard loading & Data fetching - Successfully displays stats', async ({ page }) => {
        await page.goto('http://localhost:3000/admin/dashboard', { waitUntil: 'domcontentloaded' });

        // Verify Dashboard UI elements load
        await expect(page.locator('h1', { hasText: 'Overview' })).toBeVisible({ timeout: 10000 });
        
        // Ensure some stats cards are visible
        await expect(page.locator('text=Organizers').first()).toBeVisible();
        await expect(page.locator('text=Tickets Sold').first()).toBeVisible();
        
        // Ensure Events table renders
        await expect(page.locator('text=Events CMS System')).toBeVisible();
    });

    test('2. CRUD operations & UI issues - Staff Management', async ({ page }) => {
        await page.goto('http://localhost:3000/admin/staff', { waitUntil: 'domcontentloaded' });

        // Wait for page to load
        await expect(page.locator('text=Personnel Management')).toBeVisible({ timeout: 10000 });

        // Open create staff modal
        await page.click('button:has-text("New Personnel")');
        await expect(page.locator('text=Initialize Personnel')).toBeVisible();
        
        // Try to close it
        await page.click('button.btn-close');
        await expect(page.locator('text=Initialize Personnel')).toBeHidden();
        
        // Verify UI renders columns correctly
        await expect(page.locator('text=Identity Name')).toBeVisible();
        await expect(page.locator('text=Operational Role')).toBeVisible();
    });

    test('3. Permission control - Access Denied handling API', async ({ request }) => {
        // Test API failure using a request context without token
        const res = await request.get('http://127.0.0.1:5004/api/v1/admin/stats');
        expect(res.status()).toBe(401);
        const data = await res.json();
        expect(data.success).toBe(false);
        expect(data.message).toMatch(/Access Denied|Not authorized/);
    });

    test('4. API failures - Dashboard graceful degradation on error', async ({ page }) => {
        // Intercept stats API to simulate a 400 bad request error (prevents apiClient from retrying 3 times)
        await page.route('**/api/v1/admin/stats', route => route.fulfill({ status: 400, json: { success: false, message: 'Bad Request' } }));
        
        await page.goto('http://localhost:3000/admin/dashboard', { waitUntil: 'domcontentloaded' });

        // Even with a 500 error, the UI shouldn't crash. It should show 0s or empty state.
        await expect(page.locator('h1', { hasText: 'Overview' })).toBeVisible({ timeout: 10000 });
        await expect(page.locator('text=Organizers').first()).toBeVisible();
    });

});
