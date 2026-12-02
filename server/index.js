import app from './app.js';
import { testConnection, DB_DIALECT } from './db.js';

const PORT = process.env.PORT || 5000;

app.listen(PORT, async () => {
  console.log(`=======================================================`);
  console.log(`🚀 SRMS Backend API (${DB_DIALECT.toUpperCase()}) running on http://localhost:${PORT}`);
  console.log(`📋 API Health Check: http://localhost:${PORT}/api/health`);
  console.log(`=======================================================`);
  await testConnection();
});
