import 'dotenv/config';
import { connectDatabase } from './config/db.js';
import { createApp } from './app.js';

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDatabase();
    console.log('Connected to MongoDB');
    const app = createApp();
    app.listen(PORT, () => {
      console.log(`EthioPay server running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start EthioPay server:', err.message);
    process.exit(1);
  }
}

startServer();
