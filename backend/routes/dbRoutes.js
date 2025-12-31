import express from 'express';
import { checkConnection, getTableData } from '../controllers/dbController.js';

const router = express.Router();

router.get('/status', checkConnection);
router.get('/:tableName', getTableData);

export default router;
