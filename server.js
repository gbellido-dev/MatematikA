import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const assets = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/curriculum.js', ['curriculum.js', 'text/javascript; charset=utf-8']],
  ['/assets/fox.webp', ['assets/fox.webp', 'image/webp']],
  ['/assets/topics.webp', ['assets/topics.webp', 'image/webp']],
]);

createServer(async (request, response) => {
  const path = request.url.split('?')[0];
  const asset = assets.get(path);
  if (!asset) {
    response.writeHead(404).end('Página no encontrada');
    return;
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  try {
    const [file, contentType] = asset;
    const bytes = await readFile(new URL(`./public/${file}`, import.meta.url));
    response.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': bytes.length,
      'X-Content-Type-Options': 'nosniff',
    });
    response.end(request.method === 'HEAD' ? undefined : bytes);
  } catch (error) {
    console.error(error.message);
    response.writeHead(500).end('Error al cargar la página');
  }
}).listen(Number(process.env.PORT ?? 3000), '0.0.0.0', () => {
  console.log('MatematikA está en marcha');
});
