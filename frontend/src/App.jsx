import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import AdminProgramStudents from './pages/AdminProgramStudents';
import AdminStats from './pages/AdminStats';
import ViewAllStudents from './pages/ViewAllStudents';
import StudentDetails from './pages/StudentDetails';
import AdminLoginManagement from './pages/AdminLoginManagement';
import StudentRegister from './pages/StudentRegister';
import StudentPersonalDetails from './pages/StudentPersonalDetails';
import StudentCommunicationDetails from './pages/StudentCommunicationDetails';
import StudentParentDetails from './pages/StudentParentDetails';
import StudentEducationDetails from './pages/StudentEducationDetails';
import StudentProfileDetails from './pages/StudentProfileDetails';
import StudentSemesterAcademics from './pages/StudentSemesterAcademics';
import StudentInternships from './pages/StudentInternships';
import StudentTrainings from './pages/StudentTrainings';
import StudentExperience from './pages/StudentExperience';
import StudentProjects from './pages/StudentProjects';
import StudentPublications from './pages/StudentPublications';
import StudentCertifications from './pages/StudentCertifications';
import StudentActivities from './pages/StudentActivities';
import axios from 'axios';

// Configure axios base URL
axios.defaults.baseURL = '/api';

function App() {
  return (
    <Router>
      <Navbar />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/student-register" element={<StudentRegister />} />
        <Route path="/student-personal-details" element={<StudentPersonalDetails />} />
        <Route path="/student-communication-details" element={<StudentCommunicationDetails />} />
        <Route path="/student-parent-details" element={<StudentParentDetails />} />
        <Route path="/student-education-details" element={<StudentEducationDetails />} />
        <Route path="/student-profile-details" element={<StudentProfileDetails />} />
        <Route path="/student-semester-academics" element={<StudentSemesterAcademics />} />
        <Route path="/student-internships" element={<StudentInternships />} />
        <Route path="/student-trainings" element={<StudentTrainings />} />
        <Route path="/student-experience" element={<StudentExperience />} />
        <Route path="/student-projects" element={<StudentProjects />} />
        <Route path="/student-publications" element={<StudentPublications />} />
        <Route path="/student-certifications" element={<StudentCertifications />} />
        <Route path="/student-activities" element={<StudentActivities />} />
        <Route path="/admin/stats" element={<AdminStats />} />
        <Route path="/admin/all-students" element={<ViewAllStudents />} />
        <Route path="/admin/student/:id" element={<StudentDetails />} />
        <Route path="/admin/programs/:programId/students" element={<AdminProgramStudents />} />
        <Route path="/admin/users" element={<AdminLoginManagement />} />
      </Routes>
    </Router>
  );
}

export default App;
