import express from 'express';
import multer from 'multer';
import { checkStorage, uploadFile } from '../controllers/storageController.js';

const router = express.Router();
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

router.get('/status', checkStorage);
router.post('/upload', upload.single('file'), uploadFile);

export default router;
