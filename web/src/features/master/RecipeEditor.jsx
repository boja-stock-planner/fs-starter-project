import { useEffect, useState } from 'react';
import { toApiError } from '../../shared/api/apiError.js';
import { ReasonDialog } from '../../shared/ui/ReasonDialog.jsx';
import { toast } from '../../shared/ui/Toaster.jsx';
import { useMaster, useSaveMaster } from './masterApi.js';
import { QueryState } from './QueryState.jsx';
import { RecipeRows } from './RecipeRows.jsx';
function useRecipeDraft(produkId, query) {
  const save = useSaveMaster();
  const [bahan, setBahan] = useState([]);
  const [open, setOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  useEffect(() => {
    if (query.data) setBahan(query.data.bahan);
  }, [query.data]);
  async function submit(alasan) {
    if (bahan.some((baris) => baris.isAmbiguous)) {
      setOpen(false);
      setErrorMessage('Periksa bahan.');
      return;
    }
    try {
      await save.mutateAsync({
        method: 'put',
        path: `/produk/${produkId}/resep`,
        body: {
          bahan: bahan.map((entry) =>
            entry.bahanId
              ? { bahanId: entry.bahanId, jumlah: Number(entry.jumlah) }
              : { nama: entry.nama, cara: entry.cara, jumlah: Number(entry.jumlah) },
          ),
          alasan,
        },
      });
      setOpen(false);
      setErrorMessage('');
      toast.success('Perubahan tersimpan.');
    } catch (error) {
      const problem = toApiError(error);
      setOpen(false);
      setErrorMessage(problem.fields?.bahan || '');
      if (!problem.fields?.bahan) toast.error(problem.message);
    }
  }
  return { save, bahan, setBahan, open, setOpen, errorMessage, submit };
}
export function RecipeEditor({ produkId }) {
  const query = useMaster(`/produk/${produkId}/resep`);
  const daftarBahan = useMaster('/bahan');
  const { save, bahan, setBahan, open, setOpen, errorMessage, submit } = useRecipeDraft(
    produkId,
    query,
  );
  return (
    <QueryState query={query}>
      {(resep) => (
        <section className="card">
          <p>{resep.satuan}</p>
          <QueryState query={daftarBahan}>
            {(pilihan) => <RecipeRows bahan={bahan} setBahan={setBahan} pilihan={pilihan} />}
          </QueryState>
          <button
            className="button"
            type="button"
            onClick={() => setBahan([...bahan, { nama: '', jumlah: 0, cara: 'giling' }])}
          >
            Tambah bahan
          </button>
          {errorMessage && <p className="field-error">{errorMessage}</p>}
          <p>
            Total: {bahan.reduce((total, entry) => total + Number(entry.jumlah), 0)} {resep.satuan}
          </p>
          <button
            className="button-primary"
            type="button"
            disabled={save.isPending}
            onClick={() => setOpen(true)}
          >
            {save.isPending && <span className="spinner" aria-hidden="true" />}Simpan resep
          </button>
          <ReasonDialog
            open={open}
            title="Simpan perubahan"
            description="Alasan wajib diisi supaya perubahan bisa ditelusuri."
            onConfirm={submit}
            onCancel={() => setOpen(false)}
            pending={save.isPending}
          />
        </section>
      )}
    </QueryState>
  );
}
