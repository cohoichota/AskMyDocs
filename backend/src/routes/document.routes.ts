import express from 'express';
import { uploadDocuments, getDocuments, getDocumentStatus, deleteDocument } from '../controllers/document.controller';
import { authenticate } from '../middleware/auth';
import upload from '../middleware/upload';

const router = express.Router();

router.use(authenticate);

router.post('/upload', upload.array('files[]'), uploadDocuments);
router.get('/', getDocuments);
router.get('/:id/status', getDocumentStatus);
router.delete('/:id', deleteDocument);

export default router;
