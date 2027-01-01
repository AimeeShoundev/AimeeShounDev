import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'

const types = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.glb': 'model/gltf-binary',
  '.png': 'image/png'
}

createServer(async (request, response) => {
  const path = request.url.split('?')[0]
  const file = path === '/' ? '/index.html' : path
  const type = types[extname(file)]
  if (!type || !/^\/(?:assets\/|vendor\/|music\/)?[\w.-]+$/.test(file)) {
    response.writeHead(404).end()
    return
  }
  try {
    const contents = await readFile(new URL('.' + file, import.meta.url))
    response.writeHead(200, { 'Content-Type': type }).end(contents)
  } catch {
    response.writeHead(404).end()
  }
}).listen(8047, '127.0.0.1', () => console.log('Sewer Surfer at http://127.0.0.1:8047/'))
