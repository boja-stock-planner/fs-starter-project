import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { StatusChip } from './StatusChip.jsx';
import { ReasonDialog } from './ReasonDialog.jsx';
import { InlineError } from './InlineError.jsx';
import { NumberField } from './NumberField.jsx';

afterEach(cleanup);
describe('shared feedback', () => {
  it.each([
    ['segera', 'Segera dibuat'],
    ['perlu', 'Perlu dibuat'],
    ['aman', 'Aman'],
    ['lebih', 'Kebanyakan'],
    ['belum', 'Belum bisa diperkirakan'],
    ['belum-hitung', 'Isi gudang belum dihitung'],
    ['rencana', 'Sudah direncanakan'],
  ])('shows status %s', (status, label) => {
    render(<StatusChip status={status} />);
    expect(screen.getByText(label)).toBeInTheDocument();
  });
  it('requires a reason and confirms it', () => {
    const confirm = vi.fn();
    render(
      <ReasonDialog
        open
        title="Simpan perubahan"
        description="Isi alasan"
        onConfirm={confirm}
        onCancel={() => {}}
      />,
    );
    expect(screen.getByRole('button', { name: 'Konfirmasi' })).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/Alasan/), { target: { value: 'Mesin baru' } });
    fireEvent.click(screen.getByRole('button', { name: 'Konfirmasi' }));
    expect(confirm).toHaveBeenCalledWith('Mesin baru');
  });
  it('shows retry only when available', () => {
    const { rerender } = render(<InlineError message="Gagal" />);
    expect(screen.queryByRole('button', { name: 'Coba lagi' })).not.toBeInTheDocument();
    rerender(<InlineError message="Gagal" onRetry={() => {}} />);
    expect(screen.getByRole('button', { name: 'Coba lagi' })).toBeInTheDocument();
  });
  it('associates field errors with the input', () => {
    render(
      <NumberField
        label="Giling per hari"
        unit="kg"
        value={30}
        onChange={() => {}}
        error="Harus positif"
      />,
    );
    const input = screen.getByLabelText('Giling per hari');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Harus positif');
  });
});
