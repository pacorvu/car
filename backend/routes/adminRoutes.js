import express from 'express';
import multer from 'multer';
import { requireSudoAdmin } from '../middleware/authz.js';
import {
  getHierarchy,
  createUniversity, updateUniversity, deleteUniversity,
  createSchool, updateSchool, deleteSchool,
  createProgram, updateProgram, deleteProgram,
  getProgramStudents,
  bulkUpsertProgramStudents,
  getStudentStats,
  getAllStudents,
  getStudentDetails,
  getRoles,
  getUsersByRole,
  bulkCreateStudentLogins,
  createUser,
  getStudentsWithoutLogin,
  bulkCreateSelectedStudentLogins,
  getStudentsFromExcel
} from '../controllers/adminController.js';

const router = express.Router();
const storage = multer.memoryStorage();
const upload = multer({ storage });

router.get('/hierarchy', requireSudoAdmin, getHierarchy);
router.get('/stats', requireSudoAdmin, getStudentStats);
router.get('/students', requireSudoAdmin, getAllStudents);
router.get('/students/:id', requireSudoAdmin, getStudentDetails);

router.post('/universities', requireSudoAdmin, createUniversity);
router.put('/universities/:id', requireSudoAdmin, updateUniversity);
router.delete('/universities/:id', requireSudoAdmin, deleteUniversity);

router.post('/schools', requireSudoAdmin, createSchool);
router.put('/schools/:id', requireSudoAdmin, updateSchool);
router.delete('/schools/:id', requireSudoAdmin, deleteSchool);

router.post('/programs', requireSudoAdmin, createProgram);
router.put('/programs/:id', requireSudoAdmin, updateProgram);
router.delete('/programs/:id', requireSudoAdmin, deleteProgram);
router.get('/programs/:id/students', requireSudoAdmin, getProgramStudents);
router.post('/programs/:id/students/bulk', requireSudoAdmin, upload.single('file'), bulkUpsertProgramStudents);

router.get('/roles', requireSudoAdmin, getRoles);
router.get('/roles/:roleId/users', requireSudoAdmin, getUsersByRole);
router.post('/logins/student/bulk', requireSudoAdmin, bulkCreateStudentLogins);
router.get('/logins/student/candidates', requireSudoAdmin, getStudentsWithoutLogin);
router.post('/logins/student/candidates/import', requireSudoAdmin, upload.single('file'), getStudentsFromExcel);
router.post('/logins/student/bulk-selected', requireSudoAdmin, bulkCreateSelectedStudentLogins);
router.post('/logins/create', requireSudoAdmin, createUser);

export default router;
