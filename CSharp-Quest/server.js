const http = require('http'), fs = require('fs'), path = require('path');
const page = path.join(__dirname, 'index.html');
http.createServer((req, res) => {
  fs.readFile(page, (err, data) => {
    res.writeHead(err ? 500 : 200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(err ? 'index.html not found' : data);
  });
}).listen(8080, '127.0.0.1', () => console.log('Open http://localhost:8080'));
