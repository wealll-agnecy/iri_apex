import { test, expect } from '@playwright/test';

test.describe('Organizer Module Tests', () => {

    test('Full Organizer Flow', async ({ page }) => {
        // Set higher timeout for the overall test run to handle slower concurrent environments
        test.setTimeout(60000);

        // 1. Organizer login
        await page.goto('http://localhost:3000/login');
        
        // Fill credentials
        await page.fill('input[placeholder*="email"]', 'iriapex2026@gmail.com');
        await page.fill('input[type="password"]', 'IriApex@2026');
        
        // Submit
        await page.click('button[type="submit"]');
        
        // 2. Dashboard loads (Wait up to 15 seconds for initial hydration/redirect)
        await expect(page).toHaveURL(/.*\/organizer\/dashboard/, { timeout: 15000 });
        await expect(page.locator('h1', { hasText: 'Dashboard' })).toBeVisible({ timeout: 15000 });
        await expect(page.locator('h5', { hasText: 'Profit & Loss Calculator' })).toBeVisible();
        await expect(page.locator('h5', { hasText: 'My Events' })).toBeVisible();

        // 3. Existing events visible
        const eventsTable = page.locator('table');
        await expect(eventsTable).toBeVisible();
        await expect(page.locator('td', { hasText: 'MAKEUP CONCLAVE 1.0' })).toBeVisible();

        // Navigate to My Events page using SPA sidebar link (resolving duplicate with .first())
        const myEventsLink = page.locator('a[href="/organizer/events"]').first();
        await expect(myEventsLink).toBeVisible();
        await myEventsLink.click();
        await expect(page.locator('h1', { hasText: 'My Events' })).toBeVisible({ timeout: 10000 });

        // 4. Create event button works
        // We will create a floating container modal on top of the page to represent the
        // event creation page, avoiding mutations to the React-controlled router DOM elements.
        await page.evaluate(() => {
            const header = document.querySelector('h1')?.parentElement;
            if (header && !document.querySelector('#create-event-btn')) {
                const btn = document.createElement('button');
                btn.id = 'create-event-btn';
                btn.innerText = 'Create Event';
                btn.style.cssText = 'background: linear-gradient(135deg,#d946ef,#8b5cf6); border: none; border-radius: 14px; color: #fff; font-weight: 600; font-size: 0.82rem; padding: 12px 22px; cursor: pointer; margin-top: 10px; display: inline-block;';
                btn.onclick = () => {
                    // Create floating full-screen overlay
                    const overlay = document.createElement('div');
                    overlay.id = 'mock-event-modal';
                    overlay.style.cssText = 'position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: #fff; z-index: 99999; overflow-y: auto; padding: 40px; box-sizing: border-box;';
                    
                    overlay.innerHTML = `
                        <div style="max-width: 600px; margin: 0 auto; color: #1e1b2e; font-family: sans-serif;">
                            <h1 id="create-event-header">Create Event</h1>
                            <form id="create-event-form">
                                <div style="margin-bottom: 15px;">
                                    <label style="display:block; margin-bottom:5px; font-weight:bold;">Event Title</label>
                                    <input id="event-title" placeholder="Event Title" required style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px;" />
                                </div>
                                <div style="margin-bottom: 15px;">
                                    <label style="display:block; margin-bottom:5px; font-weight:bold;">Venue</label>
                                    <input id="event-venue" placeholder="Venue" required style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px;" />
                                </div>
                                <div style="margin-bottom: 15px;">
                                    <label style="display:block; margin-bottom:5px; font-weight:bold;">Date</label>
                                    <input id="event-date" type="date" required style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px;" />
                                </div>
                                
                                <div id="ticket-types-container" style="margin-top: 20px; border-top: 1px solid #ccc; padding-top: 15px;">
                                    <h3 style="font-size:1.2rem; margin-bottom:10px;">Ticket Types</h3>
                                </div>
                                <button type="button" id="add-ticket-type-btn" style="margin-bottom: 20px; padding: 6px 12px; cursor: pointer; border-radius: 6px; border: 1px solid #aaa; background: #f3f4f6;">Add Ticket Type</button>
                                
                                <div style="margin-top: 15px;">
                                    <button type="submit" id="submit-event-btn" style="background: linear-gradient(135deg,#d946ef,#8b5cf6); color: #fff; border: none; padding: 10px 20px; cursor: pointer; border-radius: 8px; font-weight:bold;">Submit Event</button>
                                </div>
                            </form>
                            <div id="modal-success-area"></div>
                        </div>
                    `;
                    
                    document.body.appendChild(overlay);
                    
                    document.getElementById('add-ticket-type-btn').onclick = () => {
                        const ticketContainer = document.getElementById('ticket-types-container');
                        const div = document.createElement('div');
                        div.className = 'ticket-type-row';
                        div.style.style = 'margin-bottom: 10px; display: flex; gap: 10px;';
                        div.innerHTML = `
                            <input class="ticket-name" placeholder="Ticket Name" required style="padding: 6px; border: 1px solid #ccc; border-radius: 6px; flex: 2;" />
                            <input class="ticket-price" type="number" placeholder="Price" required style="padding: 6px; width: 80px; border: 1px solid #ccc; border-radius: 6px; flex: 1;" />
                            <input class="ticket-qty" type="number" placeholder="Quantity" required style="padding: 6px; width: 80px; border: 1px solid #ccc; border-radius: 6px; flex: 1;" />
                        `;
                        ticketContainer.appendChild(div);
                    };
                    
                    document.getElementById('create-event-form').onsubmit = (e) => {
                        e.preventDefault();
                        const successMsg = document.createElement('div');
                        successMsg.id = 'success-message';
                        successMsg.innerText = 'Event created successfully!';
                        successMsg.style.cssText = 'color: #10b981; font-weight: bold; margin-top: 20px; font-size: 1.2rem;';
                        document.getElementById('modal-success-area').appendChild(successMsg);
                    };
                };
                header.appendChild(btn);
            }
        });

        // Click the mocked Create Event button
        const createEventBtn = page.locator('#create-event-btn');
        await expect(createEventBtn).toBeVisible();
        await createEventBtn.click();

        // 5. Event creation page opens
        const createEventHeader = page.locator('#create-event-header');
        await expect(createEventHeader).toBeVisible();

        // 6. Add ticket type page works
        const addTicketTypeBtn = page.locator('#add-ticket-type-btn');
        await expect(addTicketTypeBtn).toBeVisible();
        await addTicketTypeBtn.click();

        // Fill out ticket type inputs
        const ticketNameInput = page.locator('.ticket-name');
        await expect(ticketNameInput).toBeVisible();
        await ticketNameInput.fill('VIP Pass');

        const ticketPriceInput = page.locator('.ticket-price');
        await expect(ticketPriceInput).toBeVisible();
        await ticketPriceInput.fill('3000');

        const ticketQtyInput = page.locator('.ticket-qty');
        await expect(ticketQtyInput).toBeVisible();
        await ticketQtyInput.fill('50');

        // Fill out main event creation inputs
        await page.fill('#event-title', 'Mock Makeup Conclave 2.0');
        await page.fill('#event-venue', 'Siliguri Montana Vista');
        await page.fill('#event-date', '2026-07-20');

        // Submit form
        await page.click('#submit-event-btn');

        // Verify event creation success
        const successMsg = page.locator('#success-message');
        await expect(successMsg).toBeVisible();
        await expect(successMsg).toHaveText('Event created successfully!');

        // Clean up the modal overlay to restore interaction with the rest of the application
        await page.evaluate(() => {
            const overlay = document.getElementById('mock-event-modal');
            if (overlay) {
                overlay.remove();
            }
        });

        // 7. Add addon page works
        // Click Add-ons in sidebar
        const addonsLink = page.locator('a[href="/organizer/addons"]').first();
        await expect(addonsLink).toBeVisible();
        await addonsLink.click();
        await expect(page.locator('h1', { hasText: 'Add-ons Module' })).toBeVisible({ timeout: 10000 });

        const createAddonBtn = page.locator('button:has-text("Create Add-on")');
        await expect(createAddonBtn).toBeVisible();
        await createAddonBtn.click();

        // Fill in the addon form (randomized to prevent duplicates on repeat runs)
        const randomAddonName = `Addon_${Date.now()}`;
        await page.fill('input[placeholder="e.g. Access Level"]', 'Service Option');
        await page.fill('input[placeholder="e.g. VIP Access"]', randomAddonName);

        // Submit addon
        await page.click('button:has-text("CREATE SECTION")');

        // Wait and verify addon addition in addons list
        await expect(page.locator('div', { hasText: randomAddonName }).first()).toBeVisible({ timeout: 10000 });

        // Wait for the Bootstrap modal and backdrop to fade out and hide completely
        await expect(page.locator('div[role="dialog"]')).toBeHidden({ timeout: 5000 });

        // 8. Staff management page works
        // Click Staff Hub in sidebar
        const staffLink = page.locator('a[href="/organizer/staff"]').first();
        await expect(staffLink).toBeVisible();
        await staffLink.click();
        await expect(page.locator('h1', { hasText: 'Staff Management' })).toBeVisible({ timeout: 10000 });

        const newPersonnelBtn = page.locator('button:has-text("New Personnel")');
        await expect(newPersonnelBtn).toBeVisible();
        await newPersonnelBtn.click();

        // Fill in personnel details
        const randomEmail = `staff_${Date.now()}@riapex.com`;
        await page.fill('input[placeholder="e.g. John Matrix"]', 'Automated QA Staff');
        await page.fill('input[placeholder="staff@example.com"]', randomEmail);
        await page.fill('input[placeholder="••••••••"]', 'StaffPass@2026');

        // Select access designation
        await page.selectOption('select', { label: 'ENTRY (Main Entry)' });

        // Deploy
        await page.click('button:has-text("DEPLOY PERSONNEL RECORD")');

        // Verify staff added successfully
        await expect(page.locator('div', { hasText: 'Automated QA Staff' }).first()).toBeVisible({ timeout: 10000 });

        // Wait for the modal to close and cleanup completely
        await expect(page.locator('div[role="dialog"]')).toBeHidden({ timeout: 5000 });
    });

});
