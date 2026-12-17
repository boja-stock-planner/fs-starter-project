import postgres from 'pg';

export function createPool(databaseUrl) {
  return new postgres.Pool({ connectionString: databaseUrl });
}

export async function withTransaction(pool, work) {
  const tx = await pool.connect();
  try {
    await tx.query('BEGIN');
    const output = await work(tx);
    await tx.query('COMMIT');
    return output;
  } catch (error) {
    await tx.query('ROLLBACK');
    throw error;
  } finally {
    tx.release();
  }
}
