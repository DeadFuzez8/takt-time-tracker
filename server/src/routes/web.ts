import path from 'node:path';
import express from 'express';

export function webRoutes() {
  const router = express.Router();
  const webPath = path.resolve(__dirname, '../../../client/dist');
  router.use(express.static(webPath));
  router.get('/{*path}', (_req, res) => res.sendFile(path.join(webPath, 'index.html')));
  return router;
}
