import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '../../app/providers.jsx';
import { server } from '../../test/server.js';
import { DaftarPanel } from '../master/MasterTabs.jsx';
import { masterMocks } from '../master/master.mocks.js';
import { AngkaDasarTab } from '../pengaturan/AngkaDasarTab.jsx';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => { cleanup(); sessionStorage.clear(); server.resetHandlers(); });
afterAll(() => server.close());
function renderPanel(panel) { return render(<MemoryRouter><AppProviders>{panel}</AppProviders></MemoryRouter>); }
async function openPemesanForm() {
  const card = (await screen.findByRole('heading', { name: 'Pemesan' })).closest('section');
  fireEvent.click(within(card).getByRole('button', { name: 'Tambah' }));
  for (const [name, value] of [['Nama', 'Warung Uji'], ['Kode', 'P01'], ['Area', 'Padang']]) fireEvent.change(within(card).getByLabelText(name), { target: { value } });
  return card;
}

it('selects a destination and saves it with a new customer', async () => {
  let created;
  server.use(
    http.get('/api/v1/ongkir/tujuan', () => HttpResponse.json({ data: [{ id: '501', nama: 'Padang, Sumatera Barat' }] })),
    http.post('/api/v1/pemesan', async ({ request }) => { created = await request.json(); return HttpResponse.json({ data: created }, { status: 201 }); }),
    ...masterMocks,
  );
  renderPanel(<DaftarPanel />);
  const card = await openPemesanForm();
  fireEvent.change(within(card).getByLabelText('Cari kota tujuan'), { target: { value: 'padang' } });
  fireEvent.click(within(card).getByRole('button', { name: 'Cari tujuan' }));
  fireEvent.click(await within(card).findByRole('button', { name: 'Pilih Padang, Sumatera Barat' }));
  fireEvent.click(within(card).getByRole('button', { name: 'Simpan perubahan' }));
  await waitFor(() => expect(created).toMatchObject({ tujuanOngkirId: '501', tujuanOngkirNama: 'Padang, Sumatera Barat' }));
});

it('allows a customer to be saved when destination search is disabled', async () => {
  let created;
  server.use(
    http.get('/api/v1/ongkir/tujuan', () => HttpResponse.json({ error: { message: 'Ongkir tidak aktif.' } }, { status: 503 })),
    http.post('/api/v1/pemesan', async ({ request }) => { created = await request.json(); return HttpResponse.json({ data: created }, { status: 201 }); }),
    ...masterMocks,
  );
  renderPanel(<DaftarPanel />);
  const card = await openPemesanForm();
  fireEvent.change(within(card).getByLabelText('Cari kota tujuan'), { target: { value: 'padang' } });
  fireEvent.click(within(card).getByRole('button', { name: 'Cari tujuan' }));
  expect(await within(card).findByText(/Ongkir tidak aktif/)).toBeInTheDocument();
  fireEvent.click(within(card).getByRole('button', { name: 'Simpan perubahan' }));
  await waitFor(() => expect(created).toMatchObject({ nama: 'Warung Uji', area: 'Padang' }));
});

it('explains when no destination matches the search', async () => {
  server.use(http.get('/api/v1/ongkir/tujuan', () => HttpResponse.json({ data: [] })), ...masterMocks);
  renderPanel(<DaftarPanel />);
  const card = await openPemesanForm();
  fireEvent.change(within(card).getByLabelText('Cari kota tujuan'), { target: { value: 'tidak ada' } });
  fireEvent.click(within(card).getByRole('button', { name: 'Cari tujuan' }));
  expect(await within(card).findByText('Lokasi tidak ditemukan.')).toBeInTheDocument();
});

it('lets the admin save an origin ID in settings', async () => {
  let saved;
  const settings = { gramPerSachet: 5, kemasPerHari: 2500, gilingKgPerHari: 30, susutGiling: 10, kirimHari: 14, masaSimpan: 30, cadangan: 10, jarakProduksi: 15, hariBikin: 4, hariKerja: [1, 2, 3, 4, 5, 6], libur: [], asalOngkirId: null };
  server.use(http.get('/api/v1/pengaturan', () => HttpResponse.json({ data: settings })),
    http.get('/api/v1/ongkir/tujuan', () => HttpResponse.json({ data: [{ id: '501', nama: 'Padang, Sumatera Barat' }] })),
    http.patch('/api/v1/pengaturan', async ({ request }) => { saved = await request.json(); return HttpResponse.json({ data: { ...settings, ...saved.nilai } }); }));
  renderPanel(<AngkaDasarTab />);
  fireEvent.change(await screen.findByLabelText('Cari kota asal'), { target: { value: 'padang' } });
  fireEvent.click(screen.getByRole('button', { name: 'Cari asal' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Pilih Padang, Sumatera Barat' }));
  expect(screen.getByLabelText('ID asal ongkir')).toHaveValue('501');
  fireEvent.click(screen.getByRole('button', { name: 'Simpan perubahan' }));
  fireEvent.change(screen.getByLabelText(/Alasan/), { target: { value: 'Asal gudang' } });
  fireEvent.click(screen.getByRole('button', { name: 'Konfirmasi' }));
  await waitFor(() => expect(saved).toEqual({ nilai: { asalOngkirId: '501' }, alasan: 'Asal gudang' }));
});
