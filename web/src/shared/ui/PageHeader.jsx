import { usePageTitle } from '../usePageTitle.js';

export function PageHeader({ eyebrow, title, pageTitle, children }) {
  usePageTitle(pageTitle || eyebrow || title);
  return (
    <section className="hello">
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      {children}
    </section>
  );
}
