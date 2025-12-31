import express from 'express';
import { login, checkStudentUSN, sendOTP, verifyOTP, sendEmailOTP, verifyEmailOTP } from '../controllers/authController.js';

const router = express.Router();

router.post('/login', login);
router.post('/check-usn', checkStudentUSN);
router.post('/send-otp', sendOTP);
router.post('/verify-otp', verifyOTP);
router.post('/send-email-otp', sendEmailOTP);
router.post('/verify-email-otp', verifyEmailOTP);

export default router;
