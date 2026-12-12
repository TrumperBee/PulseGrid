const http = require('http');
const fs = require('fs');
const path = require('path');

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

const noCacheHeaders = {
  'Cache-Control': 'no-cache, no-store, must-revalidate',
  'Pragma': 'no-cache',
  'Expires': '0'
};

const server = http.createServer((req, res) => {
  // SPA routes: anything under /status/ is served by the index.html shell so
  // the client can render a public status page without auth.
  let filePath;
  if (req.url === '/') {
    filePath = path.join(__dirname, 'index.html');
  } else if (req.url.startsWith('/status/')) {
    filePath = path.join(__dirname, 'index.html');
  } else {
    filePath = path.join(__dirname, req.url);
  }
  
  const ext = path.extname(filePath);
  const contentType = mimeTypes[ext] || 'application/octet-stream';
  
  fs.readFile(filePath, (err, data) => {
    if (err) {
      filePath = path.join(__dirname, 'index.html');
      fs.readFile(filePath, (err2, data2) => {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', ...noCacheHeaders });
        res.end(data2);
      });
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType, ...noCacheHeaders });
    res.end(data);
  });
});

server.listen(3000, () => {
  console.log('==================================================');
  console.log('🚀 PulseGrid Frontend');
  console.log('==================================================');
  console.log('Frontend: http://localhost:3000');
  console.log('Backend:  http://localhost:5000 (run separately)');
  console.log('==================================================');
  console.log('');
  console.log('To start backend:');
  console.log('  cd backend');
  console.log('  node server.js');
  console.log('');
});
