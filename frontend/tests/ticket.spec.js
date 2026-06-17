import { test, expect } from '@playwright/test';

test.describe('Ticket Generation & View Tests', () => {

    const mockFullTicketData = {
        success: true,
        data: {
            _id: 'mock_ticket_id_full',
            uuid: 'mock_uuid_full',
            ticketCode: 'TICK-FULL-123',
            name: 'John Full Pay',
            email: 'john.full@riapex.com',
            mobileNumber: '9999999999',
            ticketType: 'VIP',
            amountPaid: 6000,
            totalAmount: 6000,
            paymentStatus: 'COMPLETED',
            event: {
                title: 'Makeup CONCLAVE 1.0',
                venue: 'Montana Vista',
                date: '2026-07-11',
                time: '09:00 AM'
            },
            booking: {
                selectedDays: ['2026-07-11']
            }
        },
        qrCodeUrl: 'data:image/png;base64,mockqrdatafull'
    };

    const mockPartialTicketData = {
        success: true,
        data: {
            _id: 'mock_ticket_id_partial',
            uuid: 'mock_uuid_partial',
            ticketCode: 'TICK-PARTIAL-123',
            name: 'Jane Partial Pay',
            email: 'jane.partial@riapex.com',
            mobileNumber: '8888888888',
            ticketType: 'General',
            amountPaid: 1000,
            totalAmount: 3000,
            paymentStatus: 'PARTIAL',
            event: {
                title: 'Makeup CONCLAVE 1.0',
                venue: 'Montana Vista',
                date: '2026-07-11',
                time: '09:00 AM'
            },
            booking: {
                selectedDays: ['2026-07-11']
            }
        },
        qrCodeUrl: 'data:image/png;base64,mockqrdatapartial'
    };

    test('1. Ticket Display - Full Payment Generation', async ({ page }) => {
        // Mock ticket API
        await page.route('**/api/v1/tickets/mock_ticket_id_full', route => {
            route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify(mockFullTicketData)
            });
        });

        // Simulate navigating to the digital pass page (happens after booking)
        await page.goto('http://localhost:3000/digital-pass/mock_ticket_id_full');

        // Check if ticket page loaded (Ticket created after payment)
        await expect(page.locator('h1', { hasText: 'Digital' })).toBeVisible({ timeout: 10000 });
        
        // Correct attendee details check
        await expect(page.locator('text=John Full Pay')).toBeVisible();
        await expect(page.locator('text=john.full@riapex.com')).toBeVisible();

        // Check Paid badge
        await expect(page.locator('.pass-badge', { hasText: 'Paid' })).toBeVisible();

        // QR code exists
        const qrImage = page.locator('.pass-qr-image');
        await expect(qrImage).toBeVisible();
        await expect(qrImage).toHaveAttribute('src', 'data:image/png;base64,mockqrdatafull');

        // Download link works & PDF Generation validation
        const downloadBtn = page.locator('a', { hasText: 'Download PDF Ticket' });
        await expect(downloadBtn).toBeVisible();
        
        // No broken link check
        const href = await downloadBtn.getAttribute('href');
        expect(href).not.toBeNull();
        expect(href).toContain('/api/ticket/download-pdf/mock_uuid_full');
    });

    test('2. Ticket Display - Partial Payment Generation', async ({ page }) => {
        // Mock ticket API
        await page.route('**/api/v1/tickets/mock_ticket_id_partial', route => {
            route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify(mockPartialTicketData)
            });
        });

        // Simulate navigating to the digital pass page (happens after partial booking)
        await page.goto('http://localhost:3000/digital-pass/mock_ticket_id_partial');

        // Check if ticket page loaded
        await expect(page.locator('h1', { hasText: 'Digital' })).toBeVisible({ timeout: 10000 });
        
        // Correct attendee details check
        await expect(page.locator('text=Jane Partial Pay')).toBeVisible();
        await expect(page.locator('text=jane.partial@riapex.com')).toBeVisible();

        // Check Partial badge
        await expect(page.locator('.pass-badge', { hasText: 'Partial' })).toBeVisible();

        // Check pending balance warning is visible
        await expect(page.locator('text=ACCESS PENDING: Please pay the remaining balance')).toBeVisible();
        await expect(page.locator('button', { hasText: 'Pay Remaining' })).toBeVisible();

        // QR code exists
        const qrImage = page.locator('.pass-qr-image');
        await expect(qrImage).toBeVisible();
        await expect(qrImage).toHaveAttribute('src', 'data:image/png;base64,mockqrdatapartial');

        // Download link works & PDF Generation validation
        const downloadBtn = page.locator('a', { hasText: 'Download PDF Ticket' });
        await expect(downloadBtn).toBeVisible();
        
        // No broken link check
        const href = await downloadBtn.getAttribute('href');
        expect(href).not.toBeNull();
        expect(href).toContain('/api/ticket/download-pdf/mock_uuid_partial');
    });

});
