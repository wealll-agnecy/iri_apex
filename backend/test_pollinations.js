const fetch = require('node-fetch');
async function test() {
    try {
        console.log("Testing POST to gen.pollinations.ai...");
        const res = await fetch('https://gen.pollinations.ai/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                messages: [{ role: 'user', content: 'Hello' }]
            })
        });
        console.log(`gen.pollinations.ai POST Status: ${res.status}`);
        if (res.ok) {
            const text = await res.text();
            console.log(`gen.pollinations.ai POST Response: ${text.trim().substring(0, 50)}...`);
        }
    } catch (err) {
        console.error("gen.pollinations.ai POST Error:", err.message);
    }
}
test();
