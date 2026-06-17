import { test, expect } from '@playwright/test';

test.describe('Attendee Booking Flow Tests', () => {

    test('1. Empty Field Validation', async ({ page }) => {
        await page.goto('http://localhost:3000/iri-booking');
        
        await expect(page.locator('.ib-pay-btn')).toBeVisible({ timeout: 15000 });

        await page.click('.ib-pay-btn');

        await expect(page.locator('text=Please enter your Full Name')).toBeVisible({ timeout: 5000 });
    });

    test('2. Duplicate Booking / API Error Handling', async ({ page }) => {
        await page.goto('http://localhost:3000/iri-booking');

        await expect(page.locator('.ib-pay-btn')).toBeVisible({ timeout: 15000 });

        await page.route('**/api/v1/bookings/checkout', route => {
            route.fulfill({
                status: 400,
                contentType: 'application/json',
                body: JSON.stringify({
                    success: false,
                    message: 'Attendee already booked for this event'
                })
            });
        });

        await page.fill('input[placeholder="As per ID proof"]', 'Duplicate User');
        await page.fill('input[placeholder="10-digit mobile number"]', '9999999999');
        await page.fill('input[placeholder="Your email for tickets"]', 'duplicate@example.com');
        await page.fill('input[placeholder="Area pincode"]', '123456');
        await page.fill('textarea[placeholder="House/Flat no., Street, City, State"]', '123 Test St');

        await page.click('.ib-pay-btn');

        await expect(page.locator('text=Attendee already booked for this event')).toBeVisible({ timeout: 5000 });
    });

    test('3. Full Attendee Booking & Checkout Flow (Happy Path)', async ({ page }) => {
        test.setTimeout(45000);

        // Inject Razorpay mock BEFORE page loads
        await page.addInitScript(() => {
            window.Razorpay = class {
                constructor(options) {
                    this.options = options;
                }
                open() {
                    // Simulate successful payment completion after a short delay
                    setTimeout(() => {
                        this.options.handler({
                            razorpay_order_id: 'order_mock_123',
                            razorpay_payment_id: 'pay_mock_123',
                            razorpay_signature: 'sign_mock_123'
                        });
                    }, 500);
                }
                on() {}
            };
        });

        // Mock Checkout API
        await page.route('**/api/v1/bookings/checkout', route => {
            route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    success: true,
                    bookingId: 'mock_booking_id_123'
                })
            });
        });

        // Mock Order Creation API
        await page.route('**/api/v1/payments/create-order', route => {
            route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    success: true,
                    amount: 600000, // 6000 INR in paise
                    currency: 'INR',
                    orderId: 'order_mock_123'
                })
            });
        });

        // Mock Payment Verification API
        await page.route('**/api/v1/payments/verify', route => {
            route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    success: true,
                    ticketId: 'mock_ticket_id_123'
                })
            });
        });

        // Mock loadScript helper to avoid external razorpay JS loading failing our mock
        await page.route('https://checkout.razorpay.com/v1/checkout.js', route => {
            route.fulfill({
                status: 200,
                contentType: 'application/javascript',
                body: 'console.log("Mocked Razorpay loaded");'
            });
        });

        // Open landing page
        await page.goto('http://localhost:3000/');

        // Select event / Click register / Book ticket
        const bookNowBtn = page.locator('text=Book Your Seat').first();
        await expect(bookNowBtn).toBeVisible({ timeout: 10000 });
        await bookNowBtn.click();

        // Should navigate to booking page
        await expect(page).toHaveURL(/.*\/iri-booking/, { timeout: 10000 });

        // Wait for form to load
        await expect(page.locator('input[placeholder="As per ID proof"]')).toBeVisible({ timeout: 15000 });

        // Fill attendee information
        await page.fill('input[placeholder="As per ID proof"]', 'Automated QA Attendee');
        await page.fill('input[placeholder="10-digit mobile number"]', '9876543210');
        await page.fill('input[placeholder="Your email for tickets"]', 'qa_attendee@riapex.com');
        await page.fill('input[placeholder="Your studio or brand name"]', 'QA Automation Studio');
        await page.fill('input[placeholder="Area pincode"]', '700001');
        await page.fill('textarea[placeholder="House/Flat no., Street, City, State"]', '123 Automation Lane, Test City');

        // Add a group member
        await page.click('button:has-text("+ Add Another Member")');
        const membersRows = page.locator('.ib-member-card');
        await expect(membersRows).toHaveCount(1);
        
        await page.fill('input[placeholder="Full name"]', 'Group Member 1');
        await page.fill('input[placeholder="10-digit number"]', '9876543211');
        await page.fill('input[placeholder="Email for ticket"]', 'group_member@riapex.com');

        // Click PAY
        await page.click('.ib-pay-btn');

        // Verify booking data & Success State
        await expect(page.locator('h1', { hasText: 'Booking Confirmed!' })).toBeVisible({ timeout: 15000 });
        await expect(page.locator('text=Your payment has been successfully processed.')).toBeVisible();
    });

});
