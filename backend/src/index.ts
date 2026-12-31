import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { createApp } from './app.js';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

const port = Number(process.env.PORT || 3001);

createApp().listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
