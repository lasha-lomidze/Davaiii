const http = require('http');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

/*
 * Development only: the Expo dev server passes /api requests on to the backend on this computer.
 * A phone then needs just the one address it already loaded the app from, so sign up works on
 * Wi-Fi and through a tunnel, without opening the backend's own port in the firewall.
 */
const API_PORT = 58417;

function proxyApi(req, res) {
  const headers = { ...req.headers, host: `localhost:${API_PORT}` };
  // A page calling its own address is same-origin, whatever that address is (Wi-Fi IP, tunnel).
  // Any other origin is passed on unchanged, so the backend still rejects unknown sites.
  if (headers.origin && headers.origin.replace(/^https?:\/\//, '') === req.headers.host) {
    headers.origin = 'http://localhost:8081';
  }
  const upstream = http.request(
    { host: 'localhost', port: API_PORT, path: req.originalUrl || req.url, method: req.method, headers },
    (reply) => {
      res.writeHead(reply.statusCode, reply.headers);
      reply.pipe(res);
    },
  );
  upstream.on('error', () => {
    if (res.headersSent) return res.destroy();
    console.warn(`The backend is not running on port ${API_PORT}. Start it with "npm start" in the backend folder.`);
    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ message: 'The server isn’t running. Start the backend and try again.' }));
  });
  req.pipe(upstream);
}

const enhance = config.server.enhanceMiddleware;
config.server.enhanceMiddleware = (middleware, server) => {
  const next = enhance ? enhance(middleware, server) : middleware;
  return (req, res, done) => ((req.originalUrl || req.url).startsWith('/api/') ? proxyApi(req, res) : next(req, res, done));
};

module.exports = config;
