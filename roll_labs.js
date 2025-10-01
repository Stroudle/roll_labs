const http = require('http');
const https = require('https');

const getURL = 'https://interview.adpeai.com/api/v2/get-task';
const postURL = 'https://interview.adpeai.com/api/v2/submit-task';

console.log(`GET request to ${getURL}`);
const req = https.request(getURL, (res) => {
    let data = '';

    res.on('data', (chunk) => {
        data += chunk;
    });

    res.on('end', () => {
        console.log('GET request sucessful');
        data = JSON.parse(data);

        processRequest(data);
    });
});

req.on('error', (err) => {
    console.error('GET request error:', err.message);
});

req.end();

function processRequest(data) {
    const previousYear = new Date().getFullYear() - 1;

    // Filter transactions from previous year, group by employee ID, sum amounts, and collect 'alpha' transaction IDs
	const filter = data.transactions.filter(t => new Date(t.timeStamp).getFullYear() === previousYear).reduce((acc, t) => { 
		if (acc[t.employee.id]) {
			acc[t.employee.id].totalAmount += t.amount;

		}
		else {
			acc[t.employee.id] = {
				totalAmount: t.amount,
				transactionIDS: []		
			}
		}

		if (t.type === 'alpha') {
			acc[t.employee.id].transactionIDS.push(t.transactionID);
		}

		return acc;
	}, {});

    // Find employee with highest total amount
	const result = Object.values(filter).sort((a, b) => b.totalAmount - a.totalAmount)[0];

    const postData = JSON.stringify({
        id: data.id,
        result: result.transactionIDS // Array of transaction IDs of type 'alpha' for the employee with highest total amount
    });

    console.log(`POST request to ${postURL}`);
    const req = https.request(postURL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(postData)
            }
        },
        (res) => {
            let data = '';
            res.on('data', (chunk) => {
                data += chunk;
            });
            res.on('end', () => {
                console.log('POST request successful');
                console.log('POST request response:', data);
            });
        }
    );

    // Request BODY
    req.write(postData);

    req.on('error', (err) => {
		console.error('POST request error:', err.message);
    });

	req.end();
}

// Simple HTTP server
const server = http.createServer((req, res) => {
    console.log(`Request received: ${req.method} ${req.url}`);
    res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Access-Control-Allow-Origin': '*'
    });
    res.end(`
        <h1>Hello world</h1>
        <p>Time: ${new Date().toLocaleString()}</p>
        <p>Method: ${req.method}</p>
        <p>URL: ${req.url}</p>
    `);
});

const PORT = 3000;

server.on('error', (err) => {
    console.error('Server error:', err);
});

server.listen(PORT, () => {
    console.log(`Server running at: http://localhost:${PORT}/`);
});

// Server shutdown
process.on('SIGINT', () => {
    console.log('\n Shutting down server...');
    server.close(() => {
        console.log('Server shutdown sucessful');
        process.exit(0);
    });
});