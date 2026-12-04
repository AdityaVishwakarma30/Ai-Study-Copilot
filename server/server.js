const env = require('./config/env');
const connectDB = require('./config/db');
const app = require('./app');

async function startServer() {
  await connectDB();
  app.listen(env.port, () => {
    console.log(`AI Study Copilot API running on http://localhost:${env.port} (${env.nodeEnv})`);
  });
}

startServer();
