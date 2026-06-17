import { test, expect } from '@playwright/test';
import crypto from 'crypto';

const JWT_SECRET = '17e223991979ccf6ac79775e1a5d16d32bd1500e2907fee3f2332d4212b19be9a81d5a6d87c278d045da1ec3bd49cae9c2819648e8e3efa727d0cb1adae142ea';
const ADMIN_ID = '6a27989d1927565bda28f450';
const API_BASE = 'http://127.0.0.1:5004';

function generateAdminToken() {
    const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString('base64url');
    const payload = Buffer.from(JSON.stringify({ id: ADMIN_ID, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url');
    const signature = crypto.createHmac('sha256', JWT_SECRET).update(header + "." + payload).digest('base64url');
    return `${header}.${payload}.${signature}`;
}

test.describe('IRI-APEX QR Scanning System Tests', () => {
    let token = '';
    let eventId = '';
    let validTicketObjId = '';
    let validTicketUuid = '';
    let partialTicketUuid = '';

    test.beforeAll(async ({ request }) => {
        token = generateAdminToken();

        // Get an active event
        const eventRes = await request.get(`${API_BASE}/api/v1/events`);
        const eventData = await eventRes.json();
        if (eventData.success && eventData.data.length > 0) {
            eventId = eventData.data[0]._id;
            const ticketType = eventData.data[0].ticketTypes[0]?.name || 'General';

            // Create a valid fully paid ticket
            const fullRes = await request.post(`${API_BASE}/api/v1/bookings/demo-book`, {
                data: {
                    eventId,
                    ticketType,
                    quantity: 1,
                    contactEmail: 'scanner.full@riapex.com'
                }
            });
            const fullData = await fullRes.json();
            
            if (fullData.success && fullData.ticketId) {
                validTicketObjId = fullData.ticketId;
                // Fetch the ticket to get its UUID
                const tRes = await request.get(`${API_BASE}/api/v1/tickets/${fullData.ticketId}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                const tData = await tRes.json();
                if (tData.success && tData.data) {
                    validTicketUuid = tData.data.uuid;
                }
            }

            // Create a partial payment ticket
            const partRes = await request.post(`${API_BASE}/api/v1/bookings/demo-book`, {
                data: {
                    eventId,
                    ticketType,
                    quantity: 1,
                    contactEmail: 'scanner.partial@riapex.com',
                    partialAmount: 1 // Mock partial
                }
            });
            const partData = await partRes.json();
            if (partData.success && partData.ticketId) {
                const ptRes = await request.get(`${API_BASE}/api/v1/tickets/${partData.ticketId}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                const ptData = await ptRes.json();
                if (ptData.success && ptData.data) {
                    partialTicketUuid = ptData.data.uuid;
                }
            }
        }
    });

    test('1. QR validation - Reject invalid or missing ticket ID', async ({ request }) => {
        const res = await request.post(`${API_BASE}/api/v1/tickets/verify-scan`, {
            headers: { Authorization: `Bearer ${token}` },
            data: { ticketId: 'invalid-uuid-1234' }
        });
        const data = await res.json();
        expect(data.success).toBe(true);
        expect(data.status).toContain('DENIED');
        expect(data.message.toLowerCase()).toContain('does not match');
    });

    test('2. Staff authorization - Reject requests without valid token', async ({ request }) => {
        const res = await request.post(`${API_BASE}/api/v1/tickets/verify-scan`, {
            data: { ticketId: validTicketUuid || 'test-uuid' }
        });
        expect(res.status()).toBe(401);
        const data = await res.json();
        expect(data.message).toContain('Access Denied');
    });

    test('3. Payment pending handling - Deny entry for partial payment tickets', async ({ request }) => {
        test.skip(!partialTicketUuid, 'No partial ticket available');
        const res = await request.post(`${API_BASE}/api/v1/tickets/verify-scan`, {
            headers: { Authorization: `Bearer ${token}` },
            data: { ticketId: partialTicketUuid }
        });
        const data = await res.json();
        expect(data.success).toBe(true);
        expect(data.status).toBe('DENIED');
        expect(data.message.toLowerCase()).toContain('payment');
    });

    test('4. Entry approval - Grant entry for valid fully paid tickets', async ({ request }) => {
        test.skip(!validTicketUuid, 'No valid ticket available');
        const res = await request.post(`${API_BASE}/api/v1/tickets/verify-scan`, {
            headers: { Authorization: `Bearer ${token}` },
            data: { ticketId: validTicketUuid }
        });
        const data = await res.json();
        expect(data.success).toBe(true);
        expect(data.status).toBe('GRANTED');
        expect(data.message).toContain('Clear for Scan');
    });

    test('5. Duplicate scan prevention - Deny entry if already scanned today', async ({ request }) => {
        test.skip(!validTicketUuid, 'No valid ticket available');
        
        // 5a. Ensure the ticket has been verified/approved once
        await request.post(`${API_BASE}/api/v1/tickets/verify-scan`, {
            headers: { Authorization: `Bearer ${token}` },
            data: { ticketId: validTicketUuid }
        });

        // 5b. Mark the ticket as scanned using its Object ID since update endpoints use ObjectId usually.
        const updateRes = await request.post(`${API_BASE}/api/v1/tickets/update-entry`, {
            headers: { Authorization: `Bearer ${token}` },
            data: { ticketId: validTicketObjId }
        });
        const updateData = await updateRes.json();
        expect(updateData.success).toBe(true);
        
        // 5c. Try scanning again
        const res = await request.post(`${API_BASE}/api/v1/tickets/verify-scan`, {
            headers: { Authorization: `Bearer ${token}` },
            data: { ticketId: validTicketUuid }
        });
        const data = await res.json();
        
        expect(data.status).toBe('DENIED');
        expect(data.message).toContain('already used');
    });

    test('6. Add-on access permission - Validate API handling for addon updates', async ({ request }) => {
        test.skip(!validTicketUuid, 'No valid ticket available');
        // Test updating an addon
        const addonRes = await request.post(`${API_BASE}/api/v1/tickets/update-addons`, {
            headers: { Authorization: `Bearer ${token}` },
            data: { ticketId: validTicketObjId, itemName: 'VIP Lunch' }
        });
        
        expect(addonRes.status()).toBe(200);
    });

});
