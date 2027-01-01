import { Router } from 'express';
import { addDeaths } from '../deaths';

const router = Router();

// POST { by: 1 | -1 } — one more death, or one taken back.
router.post('/', (req, res) => {
  const by = (req.body ?? {}).by;
  if (by !== 1 && by !== -1) { res.status(400).json({ error: 'by must be 1 or -1' }); return; }
  res.json({ count: addDeaths(by) });
});

export default router;
