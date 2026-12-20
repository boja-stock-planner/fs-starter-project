import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { Drawer } from './Drawer.jsx';
import { ReasonDialog } from './ReasonDialog.jsx';
import { Tabs } from './Tabs.jsx';
import { DataTable } from './DataTable.jsx';

afterEach(cleanup);
function DrawerExample({ description }) {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" onClick={() => setOpen(true)}>Buka</button>
    <Drawer open={open} title="Detail" description={description} onClose={() => setOpen(false)}>
      <p>Isi panjang untuk memastikan dialog tetap bisa digeser.</p>
      <input aria-label="Catatan tambahan" />
      <button type="button">Simpan</button>
    </Drawer>
  </>;
}
function ReasonExample({ onConfirm }) {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" onClick={() => setOpen(true)}>Buka alasan</button>
    <ReasonDialog
      open={open}
      title="Batalkan nota"
      description="Nota No. 031 · Alasan wajib diisi."
      onConfirm={(alasan) => { onConfirm(alasan); setOpen(false); }}
      onCancel={() => setOpen(false)}
    />
  </>;
}

describe('layout components', () => {
  it('closes drawer with Escape and restores focus', async () => {
    render(<DrawerExample />);
    const button = screen.getByRole('button', { name: 'Buka' });
    button.focus();
    fireEvent.click(button);
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toBeInTheDocument();
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(button).toHaveFocus();
  });
  it('renders drawer context description alongside title and close x icon', async () => {
    render(<DrawerExample description="Nota No. 031" />);
    const opener = screen.getByRole('button', { name: 'Buka' });
    opener.focus();
    fireEvent.click(opener);
    const dialog = await screen.findByRole('dialog');
    expect(screen.getByText('Nota No. 031')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Detail' })).toBeInTheDocument();
    const close = screen.getByRole('button', { name: 'Tutup' });
    expect(close.querySelector('use')).toHaveAttribute('href', '/icons.svg#i-x');
    const save = screen.getByRole('button', { name: 'Simpan' });
    save.focus();
    fireEvent.keyDown(save, { key: 'Tab' });
    expect(dialog.contains(document.activeElement)).toBe(true);
    fireEvent.click(close);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(opener).toHaveFocus();
  });
  it('traps focus in ReasonDialog, restores focus on Escape, and blocks empty submit', async () => {
    const confirm = vi.fn();
    render(<ReasonExample onConfirm={confirm} />);
    const opener = screen.getByRole('button', { name: 'Buka alasan' });
    opener.focus();
    fireEvent.click(opener);
    const dialog = await screen.findByRole('dialog');
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    const form = dialog.querySelector('form');
    fireEvent.submit(form);
    expect(confirm).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText(/Alasan/), { target: { value: '   ' } });
    fireEvent.submit(form);
    expect(confirm).not.toHaveBeenCalled();
    const cancel = screen.getByRole('button', { name: 'Batal' });
    cancel.focus();
    fireEvent.keyDown(cancel, { key: 'Tab' });
    expect(dialog.contains(document.activeElement)).toBe(true);
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(opener).toHaveFocus();
  });
  it('offers a select for narrow layouts', () => {
    render(<Tabs label="Bagian" items={[['angka', 'Angka dasar']]} value="angka" onChange={() => {}} />);
    expect(screen.getByRole('combobox', { name: 'Bagian' })).toHaveValue('angka');
  });
  it('shows an empty state when no rows exist', () => {
    render(<DataTable columns={[{ key: 'nama', label: 'Nama' }]} rows={[]} emptyState="Belum ada data." />);
    expect(screen.getByText('Belum ada data.')).toBeInTheDocument();
  });
  it('applies column className to both th and td cells', () => {
    render(
      <DataTable
        columns={[
          { key: 'nama', label: 'Nama', className: 'col-summary' },
          { key: 'nilai', label: 'Nilai', className: 'r num' },
        ]}
        rows={[{ id: '1', nama: 'Rempah Pagi', nilai: 'Rp 10.000' }]}
        emptyState="Kosong"
      />,
    );
    expect(screen.getByRole('columnheader', { name: 'Nama' })).toHaveClass('col-summary');
    expect(screen.getByRole('cell', { name: 'Rempah Pagi' })).toHaveClass('col-summary');
    expect(screen.getByRole('columnheader', { name: 'Nilai' })).toHaveClass('r', 'num');
    expect(screen.getByRole('cell', { name: 'Rp 10.000' })).toHaveClass('r', 'num');
  });
});
