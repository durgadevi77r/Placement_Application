import http from 'http';
import app from './app.js';
import { connectDB } from './config/db.js';
import { ensureSeedAdmin } from './config/seed.js';

const PORT = process.env.PORT || 4000;

async function start() {
  await connectDB();
  await ensureSeedAdmin();
  const server = http.createServer(app);
  server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
