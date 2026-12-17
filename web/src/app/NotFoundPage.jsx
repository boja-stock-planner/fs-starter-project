import { Link } from 'react-router-dom';
import { usePageTitle } from '../shared/usePageTitle.js';

export function NotFoundPage() {
  usePageTitle('Halaman tidak ditemukan');
  return <section className="card"><h1>Halaman ini tidak ada.</h1><Link to="/">Ke Beranda</Link></section>;
}
