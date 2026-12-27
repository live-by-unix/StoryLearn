// Thin D1 helpers. All queries use prepared statements with bound params.

export async function queryOne(db, sql, params = []) {
  const stmt = db.prepare(sql).bind(...params);
  return stmt.first();
}

export async function queryAll(db, sql, params = []) {
  const stmt = db.prepare(sql).bind(...params);
  const res = await stmt.all();
  return res.results || [];
}

export async function run(db, sql, params = []) {
  const stmt = db.prepare(sql).bind(...params);
  return stmt.run();
}
