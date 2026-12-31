// Дата у вигляді «5 січня»
export function formatDate(value) {
  return new Date(value).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' });
}

// Правильна форма слова: 1 заявка, 2 заявки, 5 заявок
export function plural(count, one, few, many) {
  const lastTwo = count % 100;
  const last = count % 10;
  if (lastTwo >= 11 && lastTwo <= 14) return many;
  if (last === 1) return one;
  if (last >= 2 && last <= 4) return few;
  return many;
}
