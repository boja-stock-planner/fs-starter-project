export function EmptyState({ title, description, action }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      <p>{description}</p>
      {action}
    </section>
  );
}
