import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { Drawer } from './Drawer.jsx';
import { Tabs } from './Tabs.jsx';
import { DataTable } from './DataTable.jsx';

afterEach(cleanup);
function DrawerExample() {
  const [open, setOpen] = useState(false);
  return <><button onClick={() => setOpen(true)}>Buka</button><Drawer open={open} title="Detail" onClose={() => setOpen(false)}>Isi</Drawer></>;
}

describe('layout components', () => {
  it('closes drawer with Escape and restores focus', async () => {
    render(<DrawerExample />);
    const button = screen.getByRole('button', { name: 'Buka' });
    button.focus();
    fireEvent.click(button);
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(button).toHaveFocus();
  });
  it('offers a select for narrow layouts', () => {
    render(<Tabs label="Bagian" items={[['angka', 'Angka dasar']]} value="angka" onChange={() => {}} />);
    expect(screen.getByRole('combobox', { name: 'Bagian' })).toHaveValue('angka');
  });
  it('shows an empty state when no rows exist', () => {
    render(<DataTable columns={[{ key: 'nama', label: 'Nama' }]} rows={[]} emptyState="Belum ada data." />);
    expect(screen.getByText('Belum ada data.')).toBeInTheDocument();
  });
});
