export function DataTable({ columns, rows, emptyState }) {
  if (!rows.length) return <p>{emptyState}</p>;
  return <>
    <table className="data-table"><thead><tr>{columns.map((column) => <th key={column.key}>{column.label}</th>)}</tr></thead>
      <tbody>{rows.map((row, index) => <tr key={row.id ?? index}>{columns.map((column) => <td key={column.key}>{row[column.key]}</td>)}</tr>)}</tbody>
    </table>
    <div className="data-cards">{rows.map((row, index) => <section className="card" key={row.id ?? index}>
      {columns.map((column) => <p key={column.key}><strong>{column.label}: </strong>{row[column.key]}</p>)}
    </section>)}</div>
  </>;
}
