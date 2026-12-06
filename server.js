/* Жергілікті тексеру үшін: node server.js → http://localhost:8080 (ойын) және /teacher.html (мұғалім беті) */
const http = require('http'), fs = require('fs'), path = require('path');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
http.createServer((req, res) => {
  const name = req.url.split('?')[0] === '/' ? '/index.html' : req.url.split('?')[0];
  const file = path.join(__dirname, path.normalize(name).replace(/^(\.\.[\/\\])+/, ''));
  fs.readFile(file, (err, data) => {
    res.writeHead(err ? 404 : 200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
    res.end(err ? 'not found' : data);
  });
}).listen(8080, '127.0.0.1', () => console.log('Open http://localhost:8080'));
