import { createApp, ensureDbReady } from './app.js';
import { config } from './config.js';
import { detectLanAddresses } from './routes/tryon.js';

const app = createApp();

await ensureDbReady();

app.listen(config.port, '0.0.0.0', () => {
  const lan = detectLanAddresses()[0];
  const lanHint = lan ? ` | Phone LAN: http://${lan.address}:${config.port}` : '';
  const dbMode = config.tursoDatabaseUrl ? 'Turso libSQL' : 'Local SQLite';
  console.log(
    `[EYEFINITY] Backend server running on http://localhost:${config.port}${lanHint} (${config.nodeEnv} | DB: ${dbMode})`
  );
});
