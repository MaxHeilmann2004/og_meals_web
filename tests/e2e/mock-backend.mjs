import { createServer } from 'node:http'

// Browser requests to /api/backend are mocked in the tests; this only absorbs the server-side render's requests.
const server = createServer((request, response) => {
  const isReadinessCheck = request.url === '/'
  response.setHeader('content-type', 'application/json')
  response.setHeader('cache-control', 'no-store')
  response.writeHead(isReadinessCheck ? 200 : 503).end(JSON.stringify({ error: 'unavailable' }))
})

server.listen(4174, '127.0.0.1')
