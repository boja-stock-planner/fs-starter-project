import { usePageTitle } from '../usePageTitle.js';

export function PageHeader({ eyebrow, title }) {
  usePageTitle(eyebrow || title);
  return (
    <section className="hello">
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
    </section>
  );
}
