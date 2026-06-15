exports.handleChat = async (req, res) => {
    try {
        const { message, history } = req.body;

        if (!message) {
            return res.status(400).json({ success: false, message: 'Message is required' });
        }

        const systemInstruction = `You are "Growthutsav Assistant", the official AI support assistant for the Growthutsav Event Organizer Dashboard. 
Your job is to answer ANY questions the organizer has about their dashboard, events, ticketing, or analytics.
Always be polite, professional, and helpful.
If the user asks in Bengali, reply in Bengali. If in Hindi, reply in Hindi. If in English, reply in English.
Here is the context about the platform to base your answers on:
1. **Dashboard Overview**: The dashboard shows Total Events, Upcoming Events, Tickets Sold, and Completed Events.
2. **Profit & Loss Calculator**: A tool on the main dashboard where organizers can input Expected Revenue and Estimated Expenses to see Projected Profit or Loss.
3. **Platform Analytics**: Shows a chart of Revenue (Last Qtr, Prev Mth, Current).
4. **My Events**: Organizers can view a list of their events and click "View All" or the eye icon to see details. To create a new event, they go to the My Events section.
5. **Attendee Bookings**: Found in the Bookings tab. Organizers can see all ticket sales, amount paid, and payment status (Full Payment or Partial Payment). 
6. **Partial Payments**: If an attendee made a partial payment, the organizer can filter by 'Pending' or 'Partial' in the Bookings tab to see them.
7. **Exporting Data**: Organizers can export attendee lists as PDF or Excel using the red and green buttons at the top of the Bookings page.
8. **Staff Hub**: Organizers can add staff members. Staff can log into the Staff Terminal and use the native Scanner tool to validate tickets and QR codes at the venue.
9. **Add-ons**: Organizers can manage food and goodies (addons) in the Add-ons tab. This info also appears in the Attendee details modal.
10. **Notifications**: Real-time notifications appear in the top right bell icon dropdown, showing alerts like "Full Payment Received & Ticket Booked".
11. **Leads**: Organizers can track their unconverted leads in the Leads tab.

Answer concisely but thoroughly. If you don't know the answer to a very specific account question, advise them to contact support@iriapex.com.`;

        // 1. Google Gemini API integration (Highly recommended for production safety & reliability)
        if (process.env.GEMINI_API_KEY) {
            try {
                console.log('[CHATBOT] Using Gemini API for chat request');
                const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`;
                
                // Format messages for Gemini
                const contents = [
                    ...(history || []).map(msg => ({
                        role: msg.sender === 'bot' ? 'model' : 'user',
                        parts: [{ text: msg.text }]
                    })),
                    {
                        role: 'user',
                        parts: [{ text: message }]
                    }
                ];

                const geminiRes = await fetch(geminiUrl, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        contents: contents,
                        systemInstruction: {
                            parts: [{ text: systemInstruction }]
                        }
                    })
                });

                if (geminiRes.ok) {
                    const data = await geminiRes.json();
                    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text;
                    if (reply) {
                        return res.status(200).json({
                            success: true,
                            data: { reply }
                        });
                    }
                } else {
                    const errText = await geminiRes.text();
                    console.error('[CHATBOT_ERROR] Gemini API returned error status:', geminiRes.status, errText);
                }
            } catch (geminiErr) {
                console.error('[CHATBOT_ERROR] Gemini API call failed:', geminiErr.message);
            }
        }

        // 2. Format history for Pollinations AI (Fallback)
        const messages = [
            { role: 'system', content: systemInstruction },
            ...(history || []).map(msg => ({
                role: msg.sender === 'bot' ? 'assistant' : 'user',
                content: msg.text
            })),
            { role: 'user', content: message }
        ];

        let reply = '';
        let success = false;

        // Attempt 1: Pollinations POST
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 10000);

            // Use random User-Agent to bypass Cloudflare rate-limit fingerprint blocks
            const userAgents = [
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:109.0) Gecko/20100101 Firefox/121.0'
            ];
            const randomUA = userAgents[Math.floor(Math.random() * userAgents.length)];

            const response = await fetch('https://text.pollinations.ai/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'User-Agent': randomUA
                },
                body: JSON.stringify({
                    messages: messages
                }),
                signal: controller.signal
            });
            
            clearTimeout(timeoutId);

            if (response.ok) {
                reply = await response.text();
                success = true;
            } else {
                console.warn(`[CHATBOT] Pollinations POST returned status ${response.status}. Attempting GET fallback.`);
            }
        } catch (postErr) {
            console.error('[CHATBOT_ERROR] Pollinations POST failed:', postErr.message);
        }

        // Attempt 2: Pollinations GET Fallback (less rate-limited)
        if (!success) {
            try {
                const formattedPrompt = `${systemInstruction}\n\nChat History:\n${(history || []).map(msg => `${msg.sender === 'bot' ? 'Assistant' : 'User'}: ${msg.text}`).join('\n')}\nUser: ${message}`;
                const encodedPrompt = encodeURIComponent(formattedPrompt);
                
                const getRes = await fetch(`https://text.pollinations.ai/${encodedPrompt}?model=openai`);
                if (getRes.ok) {
                    reply = await getRes.text();
                    success = true;
                } else {
                    throw new Error(`GET fallback failed with status ${getRes.status}`);
                }
            } catch (getErr) {
                console.error('[CHATBOT_ERROR] Pollinations GET fallback failed:', getErr.message);
                throw getErr;
            }
        }

        res.status(200).json({
            success: true,
            data: {
                reply
            }
        });

    } catch (error) {
        console.error('Chatbot error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'I am experiencing a temporary issue connecting to the brain. Please try again later.' 
        });
    }
};
