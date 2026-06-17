import { test, expect } from '@playwright/test';

test.describe('Email Notification System API & Error Handling Tests', () => {

    const baseURL = 'http://127.0.0.1:5004/api/v1';

    test('1. Confirmation & Ticket Email (Resend) - Unauthorized Error', async ({ request }) => {
        // Attempting to resend a ticket without authentication should fail
        const response = await request.post(`${baseURL}/bookings/resend-ticket/mock_id`);
        
        // Verify API handles error properly (401 Unauthorized)
        expect(response.status()).toBe(401);
        
        const body = await response.json();
        expect(body.success).toBe(false);
        expect(body.message).toContain('Access Denied: Secure token missing');
    });

    test('2. Partial Payment Email - Verify Payment API Error Handling', async ({ request }) => {
        // The verify endpoint triggers confirmation/partial payment emails.
        // Sending invalid payment details should be handled gracefully.
        const response = await request.post(`${baseURL}/bookings/verify`, {
            data: {
                razorpay_order_id: 'invalid_order',
                razorpay_payment_id: 'invalid_payment',
                razorpay_signature: 'invalid_signature'
            }
        });
        
        // Verify API responds with 400 Bad Request or similar error
        expect(response.status()).toBeGreaterThanOrEqual(400);
        
        const body = await response.json();
        expect(body.success).toBe(false);
    });

    test('3. Payment Completion Email - Verify Installment API Error Handling', async ({ request }) => {
        // The verify-installment endpoint triggers the final payment completion email.
        // It requires authentication.
        const response = await request.post(`${baseURL}/bookings/verify-installment`, {
            data: {
                bookingId: 'mock_booking_id'
            }
        });
        
        // Verify API handles error properly (401 Unauthorized)
        expect(response.status()).toBe(401);
        
        const body = await response.json();
        expect(body.success).toBe(false);
        expect(body.message).toContain('Access Denied: Secure token missing');
    });

    test('4. Admin Manual Test Email - Unauthorized Error', async ({ request }) => {
        // The test-email endpoint requires admin privileges
        const response = await request.post(`${baseURL}/automation/test-email`);
        
        expect(response.status()).toBe(401);
        
        const body = await response.json();
        expect(body.success).toBe(false);
        expect(body.message).toContain('Access Denied: Secure token missing');
    });

});
