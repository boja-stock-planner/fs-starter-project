import { Router } from 'express';
import {
  produkBaru,
  produkPerubahan,
  produkQuery,
  emptyMasterQuery,
  pemesanId,
  pemesanBaru,
  pemesanPerubahan,
  bahanQuery,
  resepPerubahan,
  validate,
} from './master.schema.js';
import { findProduk, findPemesan, findBahan } from './master.repo.js';
import {
  createProduk,
  createPemesan,
  changeMaster,
  readResep,
  saveResep,
} from './master.service.js';

const CREATED_STATUS = 201;

function registerProdukRoutes(router, db) {
  router.get('/produk', async (req, res) =>
    res.json({ data: await findProduk(db, validate(produkQuery, req.query).jenis) }),
  );
  router.post('/produk', async (req, res) =>
    res
      .status(CREATED_STATUS)
      .json({ data: await createProduk(db, validate(produkBaru, req.body)) }),
  );
  router.patch('/produk/:id', async (req, res) =>
    res.json({
      data: await changeMaster(db, {
        tabel: 'produk',
        id: req.params.id,
        request: validate(produkPerubahan, req.body),
        oleh: req.user.sub,
      }),
    }),
  );
}

function registerPemesanRoutes(router, db) {
  router.get('/pemesan', async (req, res) => {
    validate(emptyMasterQuery, req.query);
    res.json({ data: await findPemesan(db) });
  });
  router.post('/pemesan', async (req, res) =>
    res
      .status(CREATED_STATUS)
      .json({ data: await createPemesan(db, validate(pemesanBaru, req.body)) }),
  );
  router.patch('/pemesan/:id', async (req, res) =>
    res.json({
      data: await changeMaster(db, {
        tabel: 'pemesan',
        id: validate(pemesanId, req.params).id,
        request: validate(pemesanPerubahan, req.body),
        oleh: req.user.sub,
      }),
    }),
  );
}

function registerResepRoutes(router, db) {
  router.get('/bahan', async (req, res) =>
    res.json({ data: await findBahan(db, validate(bahanQuery, req.query).cara) }),
  );
  router.get('/produk/:id/resep', async (req, res) => {
    validate(emptyMasterQuery, req.query);
    res.json({ data: await readResep(db, req.params.id) });
  });
  router.put('/produk/:id/resep', async (req, res) =>
    res.json({
      data: await saveResep(db, {
        id: req.params.id,
        request: validate(resepPerubahan, req.body),
        oleh: req.user.sub,
      }),
    }),
  );
}

export function masterRoutes(db) {
  const router = Router();
  registerProdukRoutes(router, db);
  registerPemesanRoutes(router, db);
  registerResepRoutes(router, db);
  return router;
}
