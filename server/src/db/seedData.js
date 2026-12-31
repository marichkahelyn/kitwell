// Тестові дані. Усі люди, адреси й телефони вигадані.

// Навчальні облікові записи для входу.
export const users = [
  { fullName: 'Адміністратор Тестовий', email: 'admin@kitwell.test', password: 'admin-demo', role: 'admin' },
  { fullName: 'Координатор Тестовий', email: 'coordinator@kitwell.test', password: 'coordinator-demo', role: 'coordinator' },
];

export const settings = [
  { key: 'infant_max_age', value: 1, description: 'Немовля: вік менший за це значення, років' },
  { key: 'child_max_age', value: 18, description: 'Дитина: вік менший за це значення, років' },
  { key: 'elderly_min_age', value: 60, description: 'Літня людина: вік від цього значення, років' },
  { key: 'stock_share_limit', value: 0.5, description: 'Ліміт концентрації: частка запасу товару на одну сім\'ю' },
  { key: 'importance_weights', value: { critical: 1, important: 0.7, normal: 0.4 }, description: 'Коефіцієнти важливості потреб' },
  {
    key: 'ahp_matrix',
    // Порядок рядків і стовпців такий самий, як у списку criteria нижче.
    value: [
      [1, 2, 1, 3, 2],
      [1 / 2, 1, 1 / 2, 2, 1],
      [1, 2, 1, 3, 2],
      [1 / 3, 1 / 2, 1 / 3, 1, 1 / 2],
      [1 / 2, 1, 1 / 2, 2, 1],
    ],
    description: 'Попарні порівняння критеріїв для методу AHP',
  },
];

// Ваги розраховано методом AHP (середнє геометричне рядків) з матриці вище.
export const criteria = [
  { code: 'children', name: 'Діти', weight: 0.29794, fullValue: 3 },
  { code: 'elderly', name: 'Люди похилого віку', weight: 0.1578, fullValue: 2 },
  { code: 'special_needs', name: 'Особливі потреби', weight: 0.29794, fullValue: 2 },
  { code: 'waiting', name: 'Очікування, днів', weight: 0.08852, fullValue: 30 },
  { code: 'last_aid', name: 'Днів від останньої допомоги', weight: 0.1578, fullValue: 60 },
];

export const ahpComparisons = [
  ['children', 'elderly', 2],
  ['children', 'special_needs', 1],
  ['children', 'waiting', 3],
  ['children', 'last_aid', 2],
  ['elderly', 'special_needs', 1 / 2],
  ['elderly', 'waiting', 2],
  ['elderly', 'last_aid', 1],
  ['special_needs', 'waiting', 3],
  ['special_needs', 'last_aid', 2],
  ['waiting', 'last_aid', 1 / 2],
];

// received — скільки надійшло. Залишок = надходження мінус видачі.
export const products = [
  { code: 'buckwheat', name: 'Гречка', category: 'food', unit: 'кг', received: 40, minStock: 15 },
  { code: 'rice', name: 'Рис', category: 'food', unit: 'кг', received: 35, minStock: 15 },
  { code: 'pasta', name: 'Макарони', category: 'food', unit: 'упаковка', received: 45, minStock: 15, allergens: ['gluten'] },
  { code: 'flour', name: 'Борошно пшеничне', category: 'food', unit: 'кг', received: 30, minStock: 10, allergens: ['gluten'] },
  { code: 'oil', name: 'Олія соняшникова', category: 'food', unit: 'пляшка', received: 18, minStock: 10 },
  { code: 'stew', name: 'Тушкована яловичина', category: 'food', unit: 'банка', received: 32, minStock: 20 },
  { code: 'fish', name: 'Рибні консерви', category: 'food', unit: 'банка', received: 28, minStock: 15, allergens: ['fish'] },
  { code: 'milk', name: 'Молоко', category: 'food', unit: 'літр', received: 24, minStock: 12, allergens: ['lactose'] },
  { code: 'milk_free', name: 'Молоко безлактозне', category: 'food', unit: 'літр', received: 6, minStock: 8, needsManualCheck: true },
  { code: 'formula', name: 'Дитяча суміш', category: 'baby', unit: 'упаковка', received: 7, minStock: 8, allergens: ['lactose'], needsManualCheck: true },
  { code: 'formula_free', name: 'Дитяча суміш безлактозна', category: 'baby', unit: 'упаковка', received: 4, minStock: 4, needsManualCheck: true },
  { code: 'diapers', name: 'Підгузки', category: 'baby', unit: 'упаковка', received: 9, minStock: 6 },
  { code: 'soap', name: 'Мило', category: 'hygiene', unit: 'шт', received: 60, minStock: 20 },
  { code: 'shampoo', name: 'Шампунь', category: 'hygiene', unit: 'пляшка', received: 16, minStock: 10 },
  { code: 'powder', name: 'Пральний порошок', category: 'household', unit: 'упаковка', received: 12, minStock: 8 },
  { code: 'pads', name: 'Пелюшки гігієнічні', category: 'hygiene', unit: 'упаковка', received: 8, minStock: 5 },
];

// [товар, заміна, вага]. Більша вага означає гіршу заміну.
export const substitutions = [
  ['buckwheat', 'rice', 1], ['rice', 'buckwheat', 1],
  ['rice', 'pasta', 1.5], ['pasta', 'rice', 1.5],
  ['flour', 'pasta', 3],
  ['stew', 'fish', 2], ['fish', 'stew', 2],
  ['milk', 'milk_free', 1], ['milk_free', 'milk', 1],
  ['formula', 'formula_free', 1.5], ['formula_free', 'formula', 1.5],
  ['shampoo', 'soap', 2.5],
];

// [товар, кого стосується, норма, важливість]
export const norms = [
  ['buckwheat', 'person', 1, 'critical'],
  ['rice', 'person', 0.5, 'important'],
  ['pasta', 'person', 1, 'important'],
  ['flour', 'household', 1, 'normal'],
  ['oil', 'household', 1, 'important'],
  ['stew', 'person', 1, 'critical'],
  ['milk', 'child', 1, 'important'],
  ['formula', 'infant', 3, 'critical'],
  ['diapers', 'infant', 2, 'critical'],
  ['soap', 'person', 1, 'important'],
  ['shampoo', 'household', 1, 'normal'],
  ['powder', 'household', 1, 'normal'],
  ['pads', 'special_needs', 1, 'important'],
];

// Член сім'ї: [ім'я, вік у роках, { special, restrictions }].
// Дата народження рахується від дня створення бази, тому дані не застарівають.
// request: [статус, скільки днів тому подано заявку]
export const households = [
  { surname: 'Коваленко', address: 'вул. Вигадана, 12, кв. 5', phone: '+380000000001',
    members: [['Олена', 34], ['Андрій', 36], ['Софія', 8], ['Максим', 0.5]], request: ['verified', 12] },
  { surname: 'Мельник', address: 'вул. Тестова, 3', phone: '+380000000002',
    members: [['Ганна', 74], ['Степан', 78, { special: true }]], request: ['verified', 20] },
  { surname: 'Шевчук', address: 'вул. Навчальна, 27, кв. 14', phone: '+380000000003',
    members: [['Ірина', 29], ['Данило', 5, { restrictions: ['gluten'] }]], request: ['verified', 6] },
  { surname: 'Бондар', address: 'вул. Прикладна, 8', phone: '+380000000004',
    members: [['Тарас', 41], ['Наталія', 39], ['Юрій', 15], ['Марта', 11], ['Остап', 7], ['Віра', 3]],
    request: ['partially_issued', 15] },
  { surname: 'Ткаченко', address: 'вул. Вигадана, 40, кв. 2', phone: '+380000000005',
    members: [['Микола', 52, { special: true }]], request: ['verified', 3] },
  { surname: 'Кравець', address: 'вул. Умовна, 19', phone: '+380000000006',
    members: [['Оксана', 27], ['Назар', 0.7, { restrictions: ['lactose'] }]], request: ['verified', 9] },
  { surname: 'Олійник', address: 'вул. Тестова, 15, кв. 31', phone: '+380000000007',
    members: [['Василь', 66], ['Марія', 63]], request: ['verified', 25] },
  { surname: 'Поліщук', address: 'вул. Навчальна, 2', phone: '+380000000008',
    members: [['Роман', 33], ['Юлія', 31], ['Дарина', 6]], request: ['new', 1] },
  { surname: 'Савчук', address: 'вул. Прикладна, 51, кв. 9', phone: '+380000000009',
    members: [['Лідія', 81, { special: true, restrictions: ['fish'] }]], request: ['verified', 30] },
  { surname: 'Гончар', address: 'вул. Умовна, 6, кв. 18', phone: '+380000000010',
    members: [['Петро', 45], ['Світлана', 44], ['Артем', 17]], request: ['new', 0] },
  { surname: 'Лисенко', address: 'вул. Вигадана, 7', phone: '+380000000011',
    members: [['Катерина', 38], ['Богдан', 13, { special: true }], ['Злата', 9]], request: ['verified', 17] },
  { surname: 'Романюк', address: 'вул. Тестова, 22, кв. 4', phone: '+380000000012',
    members: [['Ігор', 58], ['Леся', 55]], request: null },
];

// Минулі видачі. items: [товар, потрібно, видано, важливість].
// current: true — часткова видача за поточною заявкою.
export const pastIssues = [
  { surname: 'Олійник', requestedDaysAgo: 80, issuedDaysAgo: 70,
    items: [['buckwheat', 2, 2, 'critical'], ['stew', 2, 2, 'critical'], ['soap', 2, 2, 'important']] },
  { surname: 'Романюк', requestedDaysAgo: 24, issuedDaysAgo: 18,
    items: [['buckwheat', 2, 2, 'critical'], ['pasta', 2, 2, 'important'], ['oil', 1, 1, 'important']] },
  { surname: 'Бондар', current: true, issuedDaysAgo: 5,
    items: [
      ['buckwheat', 6, 3, 'critical'], ['stew', 6, 4, 'critical'], ['pasta', 6, 0, 'important'],
      ['rice', 3, 0, 'important'], ['milk', 4, 2, 'important'], ['soap', 6, 6, 'important'],
      ['oil', 1, 0, 'important'], ['flour', 1, 0, 'normal'], ['shampoo', 1, 0, 'normal'],
      ['powder', 1, 0, 'normal'],
    ] },
];
