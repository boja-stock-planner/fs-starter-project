import { readKalender } from '../kalender.js';
import { catatanRoutes } from './catatan/catatan.routes.js';
import { produksiRoutes } from './produksi/produksi.routes.js';
import { pesananRoutes } from './pesanan/pesanan.routes.js';
import { pengaturanRoutes } from './pengaturan/pengaturan.routes.js';
import { masterRoutes } from './master/master.routes.js';
import { unggahRoutes } from './unggah/unggah.routes.js';
import { gudangRoutes } from './gudang/gudang.routes.js';
import { perkiraanRoutes } from './perkiraan/perkiraan.routes.js';
import { saranRoutes } from './saran/saran.routes.js';
import { hitungRoutes } from './hitung/hitung.routes.js';
import { laporanRoutes } from './laporan/laporan.routes.js';
import { aiRoutes } from './ai/ai.routes.js';
import { botRoutes } from './ai/bot.routes.js';
import { ongkirRoutes } from './ongkir/ongkir.routes.js';

export const apiModules = [
  { path: '/catatan', createRoutes: catatanRoutes },
  { path: '/produksi', createRoutes: (db) => produksiRoutes(db, readKalender) },
  { path: '/pesanan', createRoutes: pesananRoutes },
  { path: '/pengaturan', createRoutes: pengaturanRoutes },
  { path: '/', createRoutes: masterRoutes },
  { path: '/unggahan', createRoutes: unggahRoutes },
  { path: '/gudang', createRoutes: gudangRoutes },
  { path: '/perkiraan', createRoutes: perkiraanRoutes },
  { path: '/saran-produksi', createRoutes: saranRoutes },
  { path: '/hitung-produksi', createRoutes: hitungRoutes },
  { path: '/laporan', createRoutes: laporanRoutes },
  { path: '/ai', createRoutes: aiRoutes },
  { path: '/bot', createRoutes: botRoutes },
  { path: '/ongkir', createRoutes: ongkirRoutes },
];
