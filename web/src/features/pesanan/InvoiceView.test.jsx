import { afterEach, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { InvoiceView } from './InvoiceView.jsx';
afterEach(cleanup);
it('keeps cancellation and payment balance inside the printable invoice', () => {
  render(<InvoiceView pesanan={{ ['no']: '001', tanggal: '2026-12-20', pemesan: { nama: 'Mitra' }, baris: [{ produkId: 'AL', nama: 'Rempah', qty: 1000, unit: 'pcs', harga: 100 }], diskon: 0, ongkir: 0, total: 100000, pembayaran: [{ tanggal: '2026-12-20', nominal: 20000, cara: 'transfer' }], statusKirim: 'batal', statusBayar: 'sebagian' }} />);
  expect(screen.getByAltText('Boja Bhumi')).toHaveAttribute('src', '/boja.png');
  expect(screen.getByText('Dibatalkan')).toBeInTheDocument();
  expect(screen.getByText('Rp 80.000')).toBeInTheDocument();
});
