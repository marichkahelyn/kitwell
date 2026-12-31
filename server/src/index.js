import path from 'node:path';
import { existsSync } from 'node:fs';
import express from 'express';
import { config, rootDir } from './config.js';
import { explainDbError } from './db/pool.js';
import { dashboardRouter } from './routes/dashboard.js';

const app = express();
app.use(express.json());

app.use('/api/dashboard', dashboardRouter);
app.use('/api', (req, res) => res.status(404).json({ message: 'Такої адреси немає' }));

// Після npm run build сервер сам віддає готовий сайт.
const clientDir = path.join(rootDir, 'client', 'dist');
if (existsSync(clientDir)) {
  app.use(express.static(clientDir));
  app.get('/{*page}', (req, res) => res.sendFile(path.join(clientDir, 'index.html')));
}

// Спільна обробка помилок: подробиці бачимо в терміналі, а на сайт іде коротке повідомлення.
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  console.error('ПОМИЛКА:', explainDbError(error));
  res.status(500).json({ message: 'Не вдалося отримати дані. Подробиці в терміналі.' });
});

app.listen(config.port, (error) => {
  if (error) {
    console.error(error.code === 'EADDRINUSE'
      ? `ПОМИЛКА: порт ${config.port} уже зайнятий. Закрий інший термінал із запущеним проєктом.`
      : error);
    process.exit(1);
  }
  console.log(`Сервер працює: http://localhost:${config.port}`);
});
