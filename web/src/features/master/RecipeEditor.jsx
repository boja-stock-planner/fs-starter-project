import { useEffect, useState } from 'react';
import { toApiError } from '../../shared/api/apiError.js';
import { Icon } from '../../shared/ui/Icon.jsx';
import { ReasonDialog } from '../../shared/ui/ReasonDialog.jsx';
import { toast } from '../../shared/ui/Toaster.jsx';
import { useMaster, useSaveMaster } from './masterApi.js';
import { QueryState } from './QueryState.jsx';
import { RecipeRows } from './RecipeRows.jsx';

const PESAN_TANPA_PRODUK =
  'Belum ada produk untuk diatur resepnya. Tambahkan produk dulu di Daftar pemesan & produk.';
const PESAN_RESEP_KOSONG =
  'Belum ada bahan pada resep ini. Klik Tambah bahan untuk mulai mengisi.';
const PESAN_DAFTAR_BAHAN_KOSONG =
  'Belum ada daftar bahan tersimpan. Ketik nama atau kode bahan baru.';

function RecipeIngredientsSection({ bahan, setBahan, daftarBahan }) {
  return (
    <QueryState query={daftarBahan}>
      {(pilihan) => (
        <>
          {bahan.length ? (
            <RecipeRows bahan={bahan} setBahan={setBahan} pilihan={pilihan} />
          ) : (
            <p className="small muted">{PESAN_RESEP_KOSONG}</p>
          )}
          {!pilihan.length && <p className="xs muted">{PESAN_DAFTAR_BAHAN_KOSONG}</p>}
        </>
      )}
    </QueryState>
  );
}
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
  const query = useMaster(produkId ? `/produk/${produkId}/resep` : '');
  const daftarBahan = useMaster(produkId ? '/bahan' : '');
  const { save, bahan, setBahan, open, setOpen, errorMessage, submit } = useRecipeDraft(
    produkId,
    query,
  );
  if (!produkId) return <p className="small muted">{PESAN_TANPA_PRODUK}</p>;
  return (
    <QueryState query={query}>
      {(resep) => (
        <section className="recipe-editor">
          <p className="small muted recipe-unit">{resep.satuan}</p>
          <RecipeIngredientsSection
            bahan={bahan}
            setBahan={setBahan}
            daftarBahan={daftarBahan}
          />
          {errorMessage && <p className="field-error">{errorMessage}</p>}
          <div className="recipe-footer">
            <p className="recipe-total num">
              Total: {bahan.reduce((total, entry) => total + Number(entry.jumlah), 0)} {resep.satuan}
            </p>
            <div className="row">
              <button
                className="button"
                type="button"
                onClick={() => setBahan([...bahan, { nama: '', jumlah: 0, cara: 'giling' }])}
              >
                <Icon name="plus" />Tambah bahan
              </button>
              <button
                className="button button-primary"
                type="button"
                disabled={save.isPending}
                onClick={() => setOpen(true)}
              >
                {save.isPending && <span className="spinner" aria-hidden="true" />}Simpan resep
              </button>
            </div>
          </div>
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
