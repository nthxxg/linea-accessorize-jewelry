// ESM: All relative imports require .js extensions (Node resolves .js → .ts)
import app from './app.js';
import { env } from './config/env.js';
import { initMailer } from './services/emailService.js';
import { startCronJobs } from './jobs/scheduler.js';

const PORT = env.PORT || 3001;

//app.get('/', (req, res) => res.send('Hello, World!'));

initMailer()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log(`📦 Environment: ${env.NODE_ENV}`);
      startCronJobs();
    });
  })
  .catch((err) => {
    console.error('Failed to initialize mailer:', err);
    process.exit(1);
  });