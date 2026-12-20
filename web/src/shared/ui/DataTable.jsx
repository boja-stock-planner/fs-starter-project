export function DataTable({ columns, rows, emptyState }) {
  if (!rows.length) return <p>{emptyState}</p>;
  return <><p className="table-scroll-hint">Geser tabel untuk melihat kolom lainnya.</p><div className="tbl-wrap" tabIndex={0} role="region" aria-label="Tabel dapat digeser">
    <table className="data-table"><thead><tr>{columns.map((column) => <th className={column.className} key={column.key}>{column.label}</th>)}</tr></thead>
      <tbody>{rows.map((row, index) => <tr key={row.id ?? index}>{columns.map((column) => <td className={column.className} key={column.key}>{row[column.key]}</td>)}</tr>)}</tbody>
    </table>
  </div></>;
}
