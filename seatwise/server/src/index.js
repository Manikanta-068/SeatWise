require('dotenv').config();
const app = require('./app');
const { connectDB } = require('./config/db');
const { seedIfEmpty } = require('./seed');

const PORT = process.env.PORT || 5000;

async function start() {
  await connectDB();
  await seedIfEmpty();
  app.listen(PORT, () => {
    console.log(`SeatWise API running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start SeatWise server:', err);
  process.exit(1);
});
