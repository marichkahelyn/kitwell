-- Структура бази даних Kitwell.
-- Команда npm run db:reset видаляє ці таблиці та створює їх заново.

DROP TABLE IF EXISTS
  audit_log, stock_movements, issue_items, issues, allocations, distribution_logs,
  request_items, requests, distribution_runs, norms, ahp_comparisons, criteria, substitutions, products,
  household_members, households, settings, users
CASCADE;

-- Працівники штабу
CREATE TABLE users (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  full_name     TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('coordinator', 'admin')),
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Налаштування: межі віку, ліміт концентрації, коефіцієнти важливості
CREATE TABLE settings (
  key         TEXT PRIMARY KEY,
  value       JSONB NOT NULL,
  description TEXT NOT NULL
);

-- Домогосподарства
CREATE TABLE households (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  surname    TEXT NOT NULL,
  address    TEXT NOT NULL,
  phone      TEXT NOT NULL,
  notes      TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Члени сімей. Вік не зберігається: він рахується з дати народження на дату розрахунку.
CREATE TABLE household_members (
  id                INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  household_id      INTEGER NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  full_name         TEXT NOT NULL,
  birth_date        DATE NOT NULL,
  has_special_needs BOOLEAN NOT NULL DEFAULT FALSE,
  restrictions      TEXT[] NOT NULL DEFAULT '{}'     -- наприклад {gluten,lactose}
);

-- Товари. Доступно для розподілу = quantity - reserved.
CREATE TABLE products (
  id                 INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name               TEXT NOT NULL UNIQUE,
  category           TEXT NOT NULL CHECK (category IN ('food', 'baby', 'hygiene', 'household')),
  unit               TEXT NOT NULL,
  description        TEXT NOT NULL DEFAULT '',
  allergens          TEXT[] NOT NULL DEFAULT '{}',   -- з якими обмеженнями несумісний товар
  needs_manual_check BOOLEAN NOT NULL DEFAULT FALSE, -- заміну обов'язково підтверджує людина
  quantity           INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  reserved           INTEGER NOT NULL DEFAULT 0 CHECK (reserved >= 0),
  min_stock          INTEGER NOT NULL DEFAULT 0 CHECK (min_stock >= 0),
  CHECK (reserved <= quantity)
);

-- Ребра графа замін: товар from можна замінити на товар to
CREATE TABLE substitutions (
  from_product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  to_product_id   INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  weight          NUMERIC(4, 2) NOT NULL CHECK (weight > 0), -- більша вага = гірша заміна
  PRIMARY KEY (from_product_id, to_product_id),
  CHECK (from_product_id <> to_product_id)
);

-- Норми, за якими формується набір
CREATE TABLE norms (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  applies_to TEXT NOT NULL CHECK (applies_to IN
             ('person', 'household', 'infant', 'child', 'elderly', 'special_needs')),
  amount     NUMERIC(6, 2) NOT NULL CHECK (amount > 0),
  importance TEXT NOT NULL CHECK (importance IN ('critical', 'important', 'normal')),
  UNIQUE (product_id, applies_to)
);

-- Критерії бала пріоритетності та їхні ваги
CREATE TABLE criteria (
  code       TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  weight     NUMERIC(6, 5) NOT NULL CHECK (weight BETWEEN 0 AND 1),
  full_value NUMERIC(6, 2) NOT NULL CHECK (full_value > 0), -- за якого значення показник дорівнює 1
  position   INTEGER NOT NULL UNIQUE                        -- номер рядка в матриці AHP
);

-- Попарні порівняння критеріїв для методу AHP.
-- value показує, у скільки разів перший критерій важливіший за другий (шкала Сааті від 1/9 до 9).
CREATE TABLE ahp_comparisons (
  first_code  TEXT NOT NULL REFERENCES criteria(code) ON DELETE CASCADE,
  second_code TEXT NOT NULL REFERENCES criteria(code) ON DELETE CASCADE,
  value       NUMERIC(6, 5) NOT NULL CHECK (value BETWEEN 0.11111 AND 9),
  PRIMARY KEY (first_code, second_code),
  CHECK (first_code <> second_code)
);

-- Кожну пару зберігаємо один раз: зворотне порівняння дорівнює 1 / value
CREATE UNIQUE INDEX one_comparison_per_pair
  ON ahp_comparisons (LEAST(first_code, second_code), GREATEST(first_code, second_code));

-- Запуски розподілу
CREATE TABLE distribution_runs (
  id           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  status       TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'confirmed', 'cancelled')),
  created_by   INTEGER REFERENCES users(id),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  confirmed_at TIMESTAMPTZ
);

-- Заявки.
-- active_run_id — підтверджений план, який ще не видано. Стовпець один, тому заявка
-- не може одночасно бути у двох підтверджених планах.
CREATE TABLE requests (
  id               INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  household_id     INTEGER NOT NULL REFERENCES households(id),
  status           TEXT NOT NULL DEFAULT 'new' CHECK (status IN
                   ('new', 'verified', 'ready', 'partially_issued', 'issued', 'rejected')),
  score            NUMERIC(5, 2) CHECK (score BETWEEN 0 AND 100),
  rejection_reason TEXT,
  active_run_id    INTEGER REFERENCES distribution_runs(id),
  created_by       INTEGER REFERENCES users(id),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (status <> 'rejected' OR rejection_reason IS NOT NULL),
  CHECK ((status = 'ready') = (active_run_id IS NOT NULL))
);

-- Одна сім'я може мати лише одну активну заявку
CREATE UNIQUE INDEX one_active_request_per_household
  ON requests (household_id)
  WHERE status NOT IN ('issued', 'rejected');

-- Бажаний набір: що і скільки потрібно за заявкою
CREATE TABLE request_items (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  request_id INTEGER NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  needed     INTEGER NOT NULL CHECK (needed >= 0),
  issued     INTEGER NOT NULL DEFAULT 0 CHECK (issued >= 0),
  importance TEXT NOT NULL CHECK (importance IN ('critical', 'important', 'normal')),
  UNIQUE (request_id, product_id),
  CHECK (issued <= needed)
);

-- Журнал алгоритму: що сталося на кожному кроці та чому.
-- request_item_id — потреба, product_id — товар, який розглядали (або його заміна).
CREATE TABLE distribution_logs (
  id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  run_id          INTEGER NOT NULL REFERENCES distribution_runs(id) ON DELETE CASCADE,
  step_number     INTEGER NOT NULL CHECK (step_number > 0),
  request_item_id INTEGER NOT NULL REFERENCES request_items(id),
  product_id      INTEGER REFERENCES products(id),
  action          TEXT NOT NULL CHECK (action IN
                  ('allocated', 'substituted', 'limited', 'unmet')), -- призначено, замінено, діє ліміт, не закрито
  needed          INTEGER NOT NULL CHECK (needed >= 0),              -- потреба на момент запуску
  quantity        INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),  -- скільки призначено на цьому кроці
  urgency_before  NUMERIC(5, 2) NOT NULL,
  urgency_after   NUMERIC(5, 2) NOT NULL,
  reason          TEXT NOT NULL,
  UNIQUE (run_id, step_number)
);

-- Результат розподілу: яку потребу, яким товаром і в якій кількості закриваємо.
-- Якщо product_id відрізняється від товару в request_items, це заміна.
CREATE TABLE allocations (
  id                    INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  run_id                INTEGER NOT NULL REFERENCES distribution_runs(id) ON DELETE CASCADE,
  request_item_id       INTEGER NOT NULL REFERENCES request_items(id),
  product_id            INTEGER NOT NULL REFERENCES products(id),
  quantity              INTEGER NOT NULL CHECK (quantity > 0),
  substitution_approved BOOLEAN,                         -- для замін: NULL = ще не розглянуто
  reason                TEXT NOT NULL DEFAULT '',
  UNIQUE (run_id, request_item_id, product_id)
);

-- Акти видачі
CREATE TABLE issues (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  request_id INTEGER NOT NULL REFERENCES requests(id),
  run_id     INTEGER NOT NULL REFERENCES distribution_runs(id),
  issued_by  INTEGER REFERENCES users(id),
  issued_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (request_id, run_id)
);

-- Що фактично передали за актом. Може бути менше, ніж було заплановано в allocations.
CREATE TABLE issue_items (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  issue_id      INTEGER NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
  allocation_id INTEGER NOT NULL UNIQUE REFERENCES allocations(id),
  quantity      INTEGER NOT NULL CHECK (quantity > 0)
);

-- Історія складу: надходження, резерв, скасування резерву, видача
CREATE TABLE stock_movements (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id),
  type       TEXT NOT NULL CHECK (type IN ('receipt', 'reserve', 'release', 'issue')),
  quantity   INTEGER NOT NULL CHECK (quantity > 0),
  run_id     INTEGER REFERENCES distribution_runs(id),
  created_by INTEGER REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Журнал дій працівників: хто, коли і що змінив
CREATE TABLE audit_log (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id    INTEGER REFERENCES users(id),
  action     TEXT NOT NULL,
  entity     TEXT NOT NULL,
  entity_id  INTEGER,
  details    JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Індекси для частих пошуків
CREATE INDEX idx_members_household ON household_members (household_id);
CREATE INDEX idx_requests_status ON requests (status);
CREATE INDEX idx_logs_item ON distribution_logs (request_item_id);
CREATE INDEX idx_allocations_run ON allocations (run_id);
CREATE INDEX idx_allocations_item ON allocations (request_item_id);
CREATE INDEX idx_issue_items_issue ON issue_items (issue_id);
CREATE INDEX idx_movements_product ON stock_movements (product_id);

-- Supabase вміє відкривати таблиці напряму через свій публічний API.
-- Захист рядків без жодного правила закриває цей шлях: дані доступні лише нашому серверу.
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE households ENABLE ROW LEVEL SECURITY;
ALTER TABLE household_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE substitutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE norms ENABLE ROW LEVEL SECURITY;
ALTER TABLE criteria ENABLE ROW LEVEL SECURITY;
ALTER TABLE ahp_comparisons ENABLE ROW LEVEL SECURITY;
ALTER TABLE requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE request_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE distribution_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE distribution_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE issue_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;