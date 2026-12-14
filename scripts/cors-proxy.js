/**
 * Local CORS Proxy for Web Development
 * Run: node scripts/cors-proxy.js
 */

const corsAnywhere = require("cors-anywhere");

const host = "localhost";
const port = 8010;

corsAnywhere
  .createServer({
    originWhitelist: [], // Allow all origins
    requireHeaders: [],
    removeHeaders: [],
  })
  .listen(port, host, () => {
    console.log(`CORS Proxy running on http://${host}:${port}`);

  });
