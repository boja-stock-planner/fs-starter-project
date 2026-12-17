import { pengaturanRoutes } from './pengaturan/pengaturan.routes.js';

export const apiModules = [
  { path: '/pengaturan', createRoutes: pengaturanRoutes },
];
