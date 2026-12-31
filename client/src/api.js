// Отримує дані із сервера. Якщо сталася помилка, повертає зрозуміле повідомлення.
export async function apiGet(path) {
  let response;
  try {
    response = await fetch(`/api${path}`);
  } catch {
    throw new Error('Сервер не відповідає. Перевір, чи він запущений.');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    throw new Error(data?.message ?? 'Сервер не відповідає. Перевір термінал.');
  }
  return data;
}
