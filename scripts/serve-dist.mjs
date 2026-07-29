import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, relative, resolve } from 'node:path';

const root = resolve('dist');
const port = Number(process.env.PORT || 3000);

const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

const server = createServer((req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const decodedPath = decodeURIComponent(url.pathname);
  const requestedPath = resolve(join(root, decodedPath));
  const requestedRelativePath = relative(root, requestedPath);
  const isInsideRoot = requestedRelativePath && !requestedRelativePath.startsWith('..') && !requestedRelativePath.includes(':');
  const safePath = isInsideRoot ? requestedPath : join(root, 'index.html');
  const filePath = existsSync(safePath) && statSync(safePath).isFile()
    ? safePath
    : join(root, 'index.html');

  res.setHeader('Content-Type', contentTypes[extname(filePath)] || 'application/octet-stream');
  createReadStream(filePath)
    .on('error', () => {
      res.statusCode = 500;
      res.end('Unable to read requested file.');
    })
    .pipe(res);
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Serving dist at http://localhost:${port}/`);
});
