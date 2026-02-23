// ESM: All relative imports require .js extensions (Node resolves .js → .ts)
import app from './app.js';
import { env } from './config/env.js';

const PORT = env.PORT || 3001;

//app.get('/', (req, res) => res.send('Hello, World!'));

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📦 Environment: ${env.NODE_ENV}`);
});