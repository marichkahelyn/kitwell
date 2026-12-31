import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Коренева папка проєкту
export const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

function stop(message) {
  console.error(`\nПОМИЛКА: ${message}\n`);
  process.exit(1);
}

const envFile = path.join(rootDir, '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const rawUrl = (process.env.DATABASE_URL ?? '').trim();
if (!rawUrl) stop('не знайдено DATABASE_URL. Створи файл .env у головній папці проєкту.');
if (rawUrl.includes('[') || rawUrl.includes(']')) {
  stop('у DATABASE_URL залишилися квадратні дужки. Заміни [YOUR-PASSWORD] разом із дужками на свій пароль.');
}

let url;
try {
  url = new URL(rawUrl);
} catch {
  stop('рядок DATABASE_URL записано неправильно.');
}

// Для хмарної бази з'єднання шифрується, для локальної це не потрібно.
const isLocal = ['localhost', '127.0.0.1'].includes(url.hostname);
url.searchParams.delete('sslmode');

export const config = {
  database: {
    connectionString: url.toString(),
    ssl: isLocal ? false : { rejectUnauthorized: false },
    connectionTimeoutMillis: 15000,
    max: 5,
  },
  port: Number(process.env.PORT) || 4000,
};
