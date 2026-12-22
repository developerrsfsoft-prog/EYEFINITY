import { pathToFileURL } from 'node:url';
import { createClient } from '@libsql/client';
import { config } from '../config.js';

let clientInstance = null;
let wrappedDb = null;

function normalizeValue(val) {
  if (typeof val === 'bigint') {
    return Number(val);
  }
  return val;
}

function normalizeRow(row) {
  if (!row || typeof row !== 'object') return row;
  const obj = {};
  for (const key of Object.keys(row)) {
    // libSQL Row objects also expose numeric indices; skip pure numeric indices
    if (/^\d+$/.test(key)) continue;
    obj[key] = normalizeValue(row[key]);
  }
  return obj;
}

function normalizeArgs(args) {
  if (args.length === 1 && Array.isArray(args[0])) {
    return args[0].map((v) => (v === undefined ? null : v));
  }
  return args.map((v) => (v === undefined ? null : v));
}

function createExecutorWrapper(executor, isTurso) {
  const get = async (sql, ...args) => {
    const res = await executor.execute({ sql, args: normalizeArgs(args) });
    if (!res.rows || res.rows.length === 0) return undefined;
    return normalizeRow(res.rows[0]);
  };

  const all = async (sql, ...args) => {
    const res = await executor.execute({ sql, args: normalizeArgs(args) });
    return (res.rows || []).map(normalizeRow);
  };

  const run = async (sql, ...args) => {
    const res = await executor.execute({ sql, args: normalizeArgs(args) });
    return {
      lastInsertRowid:
        res.lastInsertRowid !== undefined && res.lastInsertRowid !== null
          ? Number(res.lastInsertRowid)
          : 0,
      changes: Number(res.rowsAffected || 0),
    };
  };

  const exec = async (sql) => {
    if (typeof executor.executeMultiple === 'function') {
      return executor.executeMultiple(sql);
    }
    const statements = splitSqlStatements(sql);
    for (const stmt of statements) {
      await executor.execute(stmt);
    }
  };

  const prepare = (sql) => ({
    get: (...args) => get(sql, ...args),
    all: (...args) => all(sql, ...args),
    run: (...args) => run(sql, ...args),
  });

  return {
    raw: executor,
    isTurso,
    get,
    all,
    run,
    exec,
    prepare,
  };
}

export function splitSqlStatements(sql) {
  return String(sql || '')
    .split(/;\s*(?:\r?\n|$)/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.startsWith('--'));
}

export function getDb() {
  if (!wrappedDb) {
    const useTurso = Boolean(config.tursoDatabaseUrl);
    if (useTurso) {
      clientInstance = createClient({
        url: config.tursoDatabaseUrl,
        authToken: config.tursoAuthToken || undefined,
      });
    } else {
      clientInstance = createClient({
        url: pathToFileURL(config.databasePath).href,
      });
    }
    wrappedDb = createExecutorWrapper(clientInstance, useTurso);
  }
  return wrappedDb;
}

export function closeDb() {
  if (clientInstance) {
    try {
      clientInstance.close();
    } catch {}
    clientInstance = null;
    wrappedDb = null;
  }
}

export async function withTransaction(fn) {
  const db = getDb();
  const tx = await db.raw.transaction('write');
  const wrappedTx = createExecutorWrapper(tx, db.isTurso);
  try {
    const result = await fn(wrappedTx);
    await tx.commit();
    return result;
  } catch (err) {
    try {
      await tx.rollback();
    } catch {}
    throw err;
  } finally {
    try {
      tx.close();
    } catch {}
  }
}
