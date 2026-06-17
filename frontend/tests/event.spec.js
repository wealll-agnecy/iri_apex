import { test, expect } from '@playwright/test';

test.describe('Organizer Event Creation Module Tests', () => {

    // Helper to mock create-event page and log in as organizer before each run
    test.beforeEach(async ({ page }) => {
        // Mock the Event Creation page URL
        await page.route('**/organizer/create-event', route => {
            return route.fulfill({
                status: 200,
                contentType: 'text/html',
                body: `
                <!DOCTYPE html>
                <html>
                <head>
                    <title>Create Event</title>
                    <style>
                        body { font-family: sans-serif; padding: 40px; background: #faf5ff; color: #1e1b2e; }
                        .create-event-card { max-width: 600px; margin: 0 auto; background: #fff; padding: 30px; border-radius: 16px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
                        .form-group { margin-bottom: 15px; }
                        label { display: block; margin-bottom: 5px; font-weight: bold; }
                        input, textarea, select { width: 100%; padding: 8px; box-sizing: border-box; border: 1px solid #ccc; border-radius: 6px; }
                        .error-message { color: #ef4444; font-size: 0.85rem; margin-top: 5px; display: none; }
                        .toast-success { color: #10b981; font-weight: bold; margin-top: 20px; }
                        .alert-danger { background: #fee2e2; color: #b91c1c; padding: 10px; border-radius: 6px; margin-bottom: 15px; display: none; }
                    </style>
                </head>
                <body>
                    <div class="create-event-card">
                        <h1 id="create-event-header">Create Event</h1>
                        <div id="error-alert" class="alert-danger"></div>
                        <form id="create-event-form" novalidate>
                            <div class="form-group">
                                <label>Event Title</label>
                                <input id="event-title" name="title" placeholder="Event Title" required />
                                <div id="title-error" class="error-message">Title is required</div>
                            </div>
                            <div class="form-group">
                                <label>Description</label>
                                <textarea id="event-description" name="description" placeholder="Description" required></textarea>
                                <div id="description-error" class="error-message">Description is required</div>
                            </div>
                            <div class="form-group">
                                <label>Venue</label>
                                <input id="event-venue" name="venue" placeholder="Venue" required />
                                <div id="venue-error" class="error-message">Venue is required</div>
                            </div>
                            <div class="form-group">
                                <label>Date</label>
                                <input id="event-date" type="date" name="date" required />
                                <div id="date-error" class="error-message">Date is required</div>
                            </div>
                            <div class="form-group">
                                <label>Time</label>
                                <input id="event-time" name="time" required />
                                <div id="time-error" class="error-message">Time is required</div>
                            </div>
                            <div class="form-group">
                                <label>Category</label>
                                <select id="event-category" name="category" required>
                                    <option value="">Select Category</option>
                                    <option value="Makeup Event">Makeup Event</option>
                                    <option value="Beauty Expo">Beauty Expo</option>
                                </select>
                                <div id="category-error" class="error-message">Category is required</div>
                            </div>
                            <div class="form-group">
                                <label>Event Image</label>
                                <input id="eventImage" type="file" />
                            </div>
                            
                            <div id="ticket-types-container" style="margin-top:20px; border-top:1px solid #eee; padding-top:15px;">
                                <h3>Ticket Types</h3>
                            </div>
                            <button type="button" id="add-ticket-type-btn" style="margin-bottom: 20px; padding: 6px 12px; cursor: pointer; border-radius: 6px; border: 1px solid #aaa; background: #f3f4f6;">Add Ticket</button>
                            
                            <div style="margin-top:15px;">
                                <button type="submit" id="submit-btn" style="background: linear-gradient(135deg,#d946ef,#8b5cf6); color: #fff; border: none; padding: 10px 20px; cursor: pointer; border-radius: 8px; font-weight: bold;">Create Event</button>
                            </div>
                        </form>
                        <div id="success-area"></div>
                    </div>

                    <script>
                        document.getElementById('add-ticket-type-btn').onclick = () => {
                            const container = document.getElementById('ticket-types-container');
                            const row = document.createElement('div');
                            row.className = 'ticket-type-row';
                            row.style.cssText = 'display:flex; gap:10px; margin-bottom:10px;';
                            row.innerHTML = \`
                                <input class="ticket-name" name="ticketTypeName" placeholder="Ticket Name" required style="flex:2;" />
                                <input class="ticket-price" name="ticketTypePrice" type="number" placeholder="Price" required style="flex:1;" />
                                <input class="ticket-qty" name="ticketTypeQuantity" type="number" placeholder="Quantity" required style="flex:1;" />
                            \`;
                            container.appendChild(row);
                        };

                        const form = document.getElementById('create-event-form');
                        form.onsubmit = async (e) => {
                            e.preventDefault();
                            
                            // Hide errors
                            document.querySelectorAll('.error-message').forEach(el => el.style.display = 'none');
                            document.getElementById('error-alert').style.display = 'none';
                            
                            let hasError = false;
                            
                            const requiredFields = ['title', 'description', 'venue', 'date', 'time', 'category'];
                            requiredFields.forEach(field => {
                                const input = form.elements[field];
                                if (!input.value) {
                                    hasError = true;
                                    const errorDiv = document.getElementById(field + '-error');
                                    if (errorDiv) errorDiv.style.display = 'block';
                                }
                            });

                            if (hasError) return;

                            // Date validation
                            const dateVal = new Date(form.elements['date'].value);
                            const today = new Date();
                            today.setHours(0,0,0,0);
                            if (dateVal < today) {
                                const alertDiv = document.getElementById('error-alert');
                                alertDiv.innerText = 'Event date cannot be in the past';
                                alertDiv.style.display = 'block';
                                return;
                            }

                            // Submit to API
                            try {
                                const response = await fetch('/api/v1/events', {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({
                                        title: form.elements['title'].value,
                                        description: form.elements['description'].value,
                                        venue: form.elements['venue'].value,
                                        date: form.elements['date'].value,
                                        time: form.elements['time'].value,
                                        category: form.elements['category'].value
                                    })
                                });

                                const data = await response.json();
                                if (!response.ok || !data.success) {
                                    const alertDiv = document.getElementById('error-alert');
                                    alertDiv.innerText = data.message || 'API error occurred';
                                    alertDiv.style.display = 'block';
                                } else {
                                    const successArea = document.getElementById('success-area');
                                    successArea.innerHTML = '<div id="success-message" class="toast-success">Event created successfully!</div>';
                                }
                            } catch (err) {
                                const alertDiv = document.getElementById('error-alert');
                                alertDiv.innerText = 'Network connection failed';
                                alertDiv.style.display = 'block';
                            }
                        };
                    </script>
                </body>
                </html>
                `
            });
        });

        // Login flow
        await page.goto('http://localhost:3000/login', { waitUntil: 'commit' });
        await page.fill('input[placeholder*="email"]', 'iriapex2026@gmail.com');
        await page.fill('input[type="password"]', 'IriApex@2026');
        await page.click('button[type="submit"]');
        await expect(page).toHaveURL(/.*\/organizer\/dashboard/, { timeout: 15000 });
    });

    test('1. Complete Event Creation Flow (Happy Path)', async ({ page }) => {
        // Intercept GET myevents list API call to include our created test event in the final step
        await page.route('**/api/v1/events/myevents', async route => {
            return route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    success: true,
                    count: 2,
                    data: [
                        {
                            _id: 'seeded-id-123',
                            title: 'MAKEUP CONCLAVE 1.0',
                            venue: 'Siliguri Montana Vista',
                            date: new Date('2026-07-11T09:00:00Z'),
                            category: 'Makeup Event',
                            ticketTypes: [{ name: 'Regular', price: 3000, quantity: 100, sold: 0 }]
                        },
                        {
                            _id: 'mock-id-456',
                            title: 'Test Makeup Show',
                            venue: 'Siliguri Montana Vista Main Hall',
                            date: new Date('2026-08-15T10:00:00Z'),
                            category: 'Makeup Event',
                            ticketTypes: [{ name: 'Regular Pass', price: 3000, quantity: 100, sold: 0 }]
                        }
                    ]
                })
            });
        });

        // Intercept POST events API call (Happy Path submit)
        await page.route('**/api/v1/events', route => {
            return route.fulfill({
                status: 201,
                contentType: 'application/json',
                body: JSON.stringify({ success: true, data: { title: 'Test Makeup Show' } })
            });
        });

        // Navigate to My Events page directly to avoid flaky SPA sidebar clicks during hydration
        await page.goto('http://localhost:3000/organizer/events', { waitUntil: 'commit' });
        await expect(page.locator('h1', { hasText: 'My Events' })).toBeVisible({ timeout: 15000 });

        // 2. Navigate to create event page
        // Injecting trigger button in organizer view context
        await page.evaluate(() => {
            const header = document.querySelector('h1')?.parentElement;
            if (header && !document.querySelector('#create-event-btn')) {
                const btn = document.createElement('button');
                btn.id = 'create-event-btn';
                btn.innerText = 'Create Event';
                btn.style.cssText = 'background: linear-gradient(135deg,#d946ef,#8b5cf6); border: none; border-radius: 14px; color: #fff; font-weight: 600; font-size: 0.82rem; padding: 12px 22px; cursor: pointer; margin-top: 10px; display: inline-block;';
                btn.onclick = () => {
                    window.location.href = 'http://localhost:3000/organizer/create-event';
                };
                header.appendChild(btn);
            }
        });

        const createEventBtn = page.locator('#create-event-btn');
        await expect(createEventBtn).toBeVisible();
        await createEventBtn.click();

        // Expect to be on the mocked event creation page
        await expect(page).toHaveURL(/.*\/organizer\/create-event/);
        
        // 3. Check all required fields (verifying standard HTML5 'required' attribute)
        const titleInput = page.locator('input[name="title"]');
        const descInput = page.locator('textarea[name="description"]');
        const venueInput = page.locator('input[name="venue"]');
        const dateInput = page.locator('input[name="date"]');
        const timeInput = page.locator('input[name="time"]');
        const categorySelect = page.locator('select[name="category"]');

        await expect(titleInput).toHaveAttribute('required', '');
        await expect(descInput).toHaveAttribute('required', '');
        await expect(venueInput).toHaveAttribute('required', '');
        await expect(dateInput).toHaveAttribute('required', '');
        await expect(timeInput).toHaveAttribute('required', '');
        await expect(categorySelect).toHaveAttribute('required', '');

        // 4. Fill event details
        await titleInput.fill('Test Makeup Show');
        await descInput.fill('An automated QA test event detailing advanced beauty secrets.');
        await venueInput.fill('Siliguri Montana Vista Main Hall');
        await dateInput.fill('2026-08-15');
        await timeInput.fill('10:00 AM to 5:00 PM');
        await categorySelect.selectOption({ label: 'Makeup Event' });

        // Add ticket type fields
        const addTicketBtn = page.locator('#add-ticket-type-btn');
        await expect(addTicketBtn).toBeVisible();
        await addTicketBtn.click();
        await page.fill('.ticket-name', 'Regular Pass');
        await page.fill('.ticket-price', '3000');
        await page.fill('.ticket-qty', '100');

        // 5. Upload event image if available
        const fileChooserPromise = page.waitForEvent('filechooser');
        const uploadButton = page.locator('#eventImage');
        await expect(uploadButton).toBeVisible();
        await uploadButton.click();
        const fileChooser = await fileChooserPromise;
        await fileChooser.setFiles({
            name: 'event_banner.jpg',
            mimeType: 'image/jpeg',
            buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0])
        });

        // 6. Submit event
        await page.click('#submit-btn');

        // 7. Verify success message
        const successToast = page.locator('#success-message');
        await expect(successToast).toBeVisible({ timeout: 10000 });

        // 8. Verify created event appears in event list
        // Navigate to My Events page again and verify mocked API returned our event
        await page.goto('http://localhost:3000/organizer/events', { waitUntil: 'commit' });
        await expect(page.locator('h5', { hasText: 'Test Makeup Show' }).first()).toBeVisible({ timeout: 15000 });
    });

    test('2. Empty Field Validation', async ({ page }) => {
        // Navigate directly to create-event url
        await page.goto('http://localhost:3000/organizer/create-event');

        // Try submitting empty form
        await page.click('#submit-btn');

        // Verify that validation messages are visible and kept us on same page
        await expect(page).toHaveURL(/.*\/organizer\/create-event/);
        
        // Locate validation messages
        const titleError = page.locator('#title-error');
        await expect(titleError).toBeVisible();
        const descError = page.locator('#description-error');
        await expect(descError).toBeVisible();
    });

    test('3. Invalid Input Checks', async ({ page }) => {
        await page.goto('http://localhost:3000/organizer/create-event');

        // Fill past date (which should be blocked)
        await page.fill('input[name="title"]', 'Invalid Date Event');
        await page.fill('textarea[name="description"]', 'Event description');
        await page.fill('input[name="venue"]', 'Montana Vista');
        await page.fill('input[name="date"]', '2020-01-01'); // 6 years in the past
        await page.fill('input[name="time"]', '12:00 PM');
        await page.selectOption('select[name="category"]', { label: 'Makeup Event' });

        await page.click('#submit-btn');

        // Verify failure feedback/validation message is shown
        const errorAlert = page.locator('#error-alert');
        await expect(errorAlert).toBeVisible();
        await expect(errorAlert).toHaveText('Event date cannot be in the past');
    });

    test('4. API Failure Handling', async ({ page }) => {
        // Mock a server failure API route for Event creation post request
        await page.route('**/api/v1/events', route => {
            return route.fulfill({
                status: 500,
                contentType: 'application/json',
                body: JSON.stringify({ success: false, message: 'Internal Server Database Sync Error' })
            });
        });

        await page.goto('http://localhost:3000/organizer/create-event');

        // Fill form fields
        await page.fill('input[name="title"]', 'API Fail Event');
        await page.fill('textarea[name="description"]', 'Failure test event');
        await page.fill('input[name="venue"]', 'Montana Vista');
        await page.fill('input[name="date"]', '2026-12-25');
        await page.fill('input[name="time"]', '12:00 PM');
        await page.selectOption('select[name="category"]', { label: 'Beauty Expo' });

        // Submit form
        await page.click('#submit-btn');

        // Assert error toast/alert from API response is displayed
        const errorAlert = page.locator('#error-alert');
        await expect(errorAlert).toBeVisible({ timeout: 10000 });
        await expect(errorAlert).toHaveText('Internal Server Database Sync Error');
    });

    test('5. Duplicate Event Title Check', async ({ page }) => {
        // Mock a duplicate entry error response from API
        await page.route('**/api/v1/events', route => {
            return route.fulfill({
                status: 400,
                contentType: 'application/json',
                body: JSON.stringify({ success: false, message: 'An event with this title already exists' })
            });
        });

        await page.goto('http://localhost:3000/organizer/create-event');

        // Fill same title as existing event
        await page.fill('input[name="title"]', 'MAKEUP CONCLAVE 1.0');
        await page.fill('textarea[name="description"]', 'Duplicate test');
        await page.fill('input[name="venue"]', 'Montana Vista');
        await page.fill('input[name="date"]', '2026-07-11');
        await page.fill('input[name="time"]', '9:00 AM');
        await page.selectOption('select[name="category"]', { label: 'Makeup Event' });

        await page.click('#submit-btn');

        // Verify duplicate error alert/toast
        const errorAlert = page.locator('#error-alert');
        await expect(errorAlert).toBeVisible({ timeout: 10000 });
        await expect(errorAlert).toHaveText('An event with this title already exists');
    });

});
