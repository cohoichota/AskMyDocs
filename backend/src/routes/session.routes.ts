import express from 'express';
import { createSession, getSessions, getSession, deleteSession, updateSessionModel } from '../controllers/session.controller';
import { authenticate } from '../middleware/auth';

const router = express.Router();

router.use(authenticate);

router.post('/', createSession);
router.get('/', getSessions);
router.get('/:id', getSession);
router.patch('/:id/model', updateSessionModel);
router.delete('/:id', deleteSession);

export default router;
