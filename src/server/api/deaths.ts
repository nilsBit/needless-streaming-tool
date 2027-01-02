import { Router } from 'express';
import { addDeaths, deathCount, resetDeaths } from '../deaths';

const router = Router();

router.get('/', (_req, res) => {
  res.json({ count: deathCount() });
});

// POST { by: 1 | -1 } — one more death, or one taken back.
router.post('/', (req, res) => {
  const by = (req.body ?? {}).by;
  if (by !== 1 && by !== -1) { res.status(400).json({ error: 'by must be 1 or -1' }); return; }
  res.json({ count: addDeaths(by) });
});

// Back to zero.
router.delete('/', (_req, res) => {
  res.json({ count: resetDeaths() });
});

export default router;
