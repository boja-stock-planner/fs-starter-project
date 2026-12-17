export async function findPengaturan(db) {
  const { rows } = await db.query('SELECT kunci, nilai FROM pengaturan ORDER BY kunci');
  return Object.fromEntries(rows.map(({ kunci, nilai }) => [kunci, nilai]));
}

export async function findPengaturanAndLock(tx) {
  const { rows } = await tx.query('SELECT kunci, nilai FROM pengaturan ORDER BY kunci FOR UPDATE');
  return Object.fromEntries(rows.map(({ kunci, nilai }) => [kunci, nilai]));
}

export async function updatePengaturan(db, patch) {
  for (const [key, value] of Object.entries(patch)) {
    await db.query('UPDATE pengaturan SET nilai = $2::jsonb WHERE kunci = $1', [
      key,
      JSON.stringify(value),
    ]);
  }
}
