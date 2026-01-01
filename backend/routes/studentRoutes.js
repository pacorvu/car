import express from 'express';
import { 
  getPersonalDetails, 
  updatePersonalDetails,
  getCommunicationDetails,
  updateCommunicationDetails,
  getParentDetails,
  updateParentDetails,
  getEducationDetails,
  updateEducationDetails,
  getProfileDetails,
  updateProfileDetails,
  getDropdownOptions,
  createSpecialization,
  getRegistrationStatus
} from '../controllers/studentController.js';

const router = express.Router();

router.post('/status', getRegistrationStatus);
router.get('/dropdown-options', getDropdownOptions);
router.post('/specializations', createSpecialization);
router.post('/personal-details', getPersonalDetails);
router.put('/personal-details', updatePersonalDetails);

router.post('/communication-details', getCommunicationDetails);
router.put('/communication-details', updateCommunicationDetails);

router.post('/parent-details', getParentDetails);
router.put('/parent-details', updateParentDetails);

router.post('/education-details', getEducationDetails);
router.put('/education-details', updateEducationDetails);

router.post('/profile-details', getProfileDetails);
router.put('/profile-details', updateProfileDetails);

export default router;
