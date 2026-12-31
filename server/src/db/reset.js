// Створює таблиці заново та заповнює їх тестовими даними.
// УВАГА: усі попередні дані в таблицях Kitwell видаляються.
import { readFile } from "node:fs/promises";
import bcrypt from "bcryptjs";
import { pool, explainDbError } from "./pool.js";
import * as data from "./seedData.js";

const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

// Вік у роках перетворюємо на дату народження (РРРР-ММ-ДД).
// Для старших за рік додаємо 40 днів, щоб день народження не припав на сьогодні.
function birthDate(age) {
  const extraDays = age < 1 ? 0 : 40;
  return daysAgo(Math.round(age * 365.25) + extraDays)
    .toISOString()
    .slice(0, 10);
}

// Додає рядок у таблицю та повертає його id (якщо він є).
// Назви таблиць і стовпців пишемо лише ми, а значення передаються окремо через $1, $2...
async function insert(db, table, row) {
  const columns = Object.keys(row);
  const places = columns.map((_, index) => `$${index + 1}`);
  const { rows } = await db.query(
    `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${places.join(", ")}) RETURNING *`,
    Object.values(row),
  );
  return rows[0].id;
}

async function insertUsers(db) {
  const ids = {};
  for (const user of data.users) {
    ids[user.role] = await insert(db, "users", {
      full_name: user.fullName,
      email: user.email,
      password_hash: await bcrypt.hash(user.password, 10), // сам пароль не зберігаємо
      role: user.role,
    });
  }
  return ids;
}

async function insertProducts(db, userId) {
  const ids = {};
  for (const item of data.products) {
    ids[item.code] = await insert(db, "products", {
      name: item.name,
      category: item.category,
      unit: item.unit,
      allergens: item.allergens ?? [],
      needs_manual_check: item.needsManualCheck ?? false,
      quantity: item.received,
      min_stock: item.minStock,
    });
    await insert(db, "stock_movements", {
      product_id: ids[item.code],
      type: "receipt",
      quantity: item.received,
      created_by: userId,
      created_at: daysAgo(90),
    });
  }
  return ids;
}

async function insertRules(db, productIds) {
  for (const { key, value, description } of data.settings) {
    await insert(db, "settings", {
      key,
      value: JSON.stringify(value),
      description,
    });
  }
  for (const [index, item] of data.criteria.entries()) {
    await insert(db, "criteria", {
      code: item.code,
      name: item.name,
      weight: item.weight,
      full_value: item.fullValue,
      position: index + 1,
    });
  }
  for (const [first, second, value] of data.ahpComparisons) {
    await insert(db, "ahp_comparisons", {
      first_code: first,
      second_code: second,
      value,
    });
  }
  for (const [from, to, weight] of data.substitutions) {
    await insert(db, "substitutions", {
      from_product_id: productIds[from],
      to_product_id: productIds[to],
      weight,
    });
  }
  for (const [product, appliesTo, amount, importance] of data.norms) {
    await insert(db, "norms", {
      product_id: productIds[product],
      applies_to: appliesTo,
      amount,
      importance,
    });
  }
}

async function insertHouseholds(db, userId) {
  const result = {};
  for (const item of data.households) {
    const householdId = await insert(db, "households", {
      surname: item.surname,
      address: item.address,
      phone: item.phone,
      created_at: daysAgo(90),
    });
    for (const [name, age, extra = {}] of item.members) {
      await insert(db, "household_members", {
        household_id: householdId,
        full_name: `${item.surname} ${name}`,
        birth_date: birthDate(age),
        has_special_needs: extra.special ?? false,
        restrictions: extra.restrictions ?? [],
      });
    }
    let requestId = null;
    if (item.request) {
      const [status, days] = item.request;
      requestId = await insert(db, "requests", {
        household_id: householdId,
        status,
        created_by: userId,
        created_at: daysAgo(days),
      });
    }
    result[item.surname] = { householdId, requestId };
  }
  return result;
}

// Минулі видачі проходять той самий шлях, що й справжні: план, резерв, видача.
async function insertPastIssues(db, households, productIds, userId) {
  for (const past of data.pastIssues) {
    const family = households[past.surname];
    const issuedAt = daysAgo(past.issuedDaysAgo);
    const requestId = past.current
      ? family.requestId
      : await insert(db, "requests", {
          household_id: family.householdId,
          status: "issued",
          created_by: userId,
          created_at: daysAgo(past.requestedDaysAgo),
        });
    const runId = await insert(db, "distribution_runs", {
      status: "confirmed",
      created_by: userId,
      created_at: issuedAt,
      confirmed_at: issuedAt,
    });

    const issueId = await insert(db, "issues", {
      request_id: requestId,
      run_id: runId,
      issued_by: userId,
      issued_at: issuedAt,
    });

    for (const [code, needed, issued, importance] of past.items) {
      const productId = productIds[code];
      const itemId = await insert(db, "request_items", {
        request_id: requestId,
        product_id: productId,
        needed,
        issued,
        importance,
      });
      if (issued === 0) continue;

      const allocationId = await insert(db, "allocations", {
        run_id: runId,
        request_item_id: itemId,
        product_id: productId,
        quantity: issued,
        reason: "Тестовий запис про минулу видачу",
      });
      await insert(db, "issue_items", {
        issue_id: issueId,
        allocation_id: allocationId,
        quantity: issued,
      });
      for (const type of ["reserve", "issue"]) {
        await insert(db, "stock_movements", {
          product_id: productId,
          type,
          quantity: issued,
          run_id: runId,
          created_by: userId,
          created_at: issuedAt,
        });
      }
      await db.query(
        "UPDATE products SET quantity = quantity - $1 WHERE id = $2",
        [issued, productId],
      );
    }
  }
}

async function reset() {
  const schema = await readFile(
    new URL("./schema.sql", import.meta.url),
    "utf8",
  );
  console.log("Підключення до бази...");
  const db = await pool.connect();
  try {
    console.log("Створення таблиць і тестових даних (до хвилини)...");
    // Транзакція: або виконається все, або нічого.
    await db.query("BEGIN");
    await db.query(schema);
    const userId = (await insertUsers(db)).coordinator;
    const productIds = await insertProducts(db, userId);
    await insertRules(db, productIds);
    const households = await insertHouseholds(db, userId);
    await insertPastIssues(db, households, productIds, userId);
    await db.query("COMMIT");
    console.log(
      `ГОТОВО. Домогосподарств: ${data.households.length}, товарів: ${data.products.length}.`,
    );
  } catch (error) {
    await db.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    db.release();
  }
}

try {
  await reset();
} catch (error) {
  console.error(`\nПОМИЛКА: ${explainDbError(error)}\n`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
