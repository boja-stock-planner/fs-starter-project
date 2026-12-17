export async function findPengaturan(db, lock = false) {
  const { rows } = await db.query(
    `SELECT kunci, nilai FROM pengaturan ORDER BY kunci${lock ? ' FOR UPDATE' : ''}`,
  );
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
