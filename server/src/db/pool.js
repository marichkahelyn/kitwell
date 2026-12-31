import pg from 'pg';
import { config } from '../config.js';

// Тип DATE повертаємо рядком РРРР-ММ-ДД, щоб часовий пояс не зсував день.
pg.types.setTypeParser(1082, (value) => value);

// Пул тримає кілька відкритих з'єднань і видає їх запитам по черзі.
export const pool = new pg.Pool(config.database);

// Хмарна база може закрити неактивне з'єднання. Сервер через це не повинен падати.
pool.on('error', (error) => {
  console.error('З\'єднання з базою закрилося:', error.message);
});

// Пояснює найчастіші помилки підключення простими словами.
export function explainDbError(error) {
  const text = `${error.code ?? ''} ${error.message ?? ''}`;
  if (/28P01|password authentication/i.test(text)) return 'неправильний пароль бази даних у файлі .env.';
  if (/tenant|user not found/i.test(text)) return 'неправильне ім\'я користувача в DATABASE_URL. Скопіюй рядок Session pooler ще раз.';
  if (/ENOTFOUND|EAI_AGAIN|ENETUNREACH/.test(text)) return 'не знайдено адресу бази. Перевір чи скопійовано саме рядок Session pooler.';
  if (/timeout|ETIMEDOUT|ECONNREFUSED/i.test(text)) return 'база не відповідає. Перевір інтернет і чи проєкт у Supabase не на паузі.';
  if (/42P01/.test(text)) return 'у базі немає таблиць. Виконай команду npm run db:reset.';
  return error.message || String(error.code);
}
