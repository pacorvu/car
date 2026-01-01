import React from 'react';
import {
  Box,
  Step,
  StepIcon,
  StepIndicator,
  StepNumber,
  StepSeparator,
  StepStatus,
  StepTitle,
  Stepper,
  Text,
  Badge,
  VStack,
  useColorModeValue
} from '@chakra-ui/react';
import { useNavigate, useLocation } from 'react-router-dom';

const steps = [
  { title: 'Verification', path: '/student-register' },
  { title: 'Personal', path: '/student-personal-details' },
  { title: 'Parent', path: '/student-parent-details' },
  { title: 'Communication', path: '/student-communication-details' },
  { title: 'Education', path: '/student-education-details' },
  { title: 'Profile', path: '/student-profile-details' },
  { title: 'Semesters', path: '/student-semester-academics' },
  { title: 'Internships', path: '/student-internships' },
  { title: 'Trainings', path: '/student-trainings' },
  { title: 'Experience', path: '/student-experience' },
  { title: 'Projects', path: '/student-projects' },
  { title: 'Publications', path: '/student-publications' },
  { title: 'Certifications', path: '/student-certifications' },
  { title: 'Activities', path: '/student-activities' },
];

const parts = [
  { id: 1, name: 'Verification', range: [0, 0] },
  { id: 2, name: 'Personal Details', range: [1, 3] },
  { id: 3, name: 'Academic & Profile', range: [4, 6] },
  { id: 4, name: 'Professional Experience', range: [7, 9] },
  { id: 5, name: 'Achievements & Activities', range: [10, 13] }
];

const RegistrationStepper = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const bg = useColorModeValue('white', 'gray.800');

  const activeStepIndex = steps.findIndex(step => step.path === location.pathname);
  
  // Find current part
  const currentPart = parts.find(p => activeStepIndex >= p.range[0] && activeStepIndex <= p.range[1]);

  // If page not in steps (e.g. register page), don't show stepper or show default
  if (!currentPart) return null;

  const handleStepClick = (path) => {
    // Free navigation within the same part is allowed
    // Navigation to other parts is restricted (must be done via Next button on last step of part)
    
    // Check which part the target path belongs to
    const targetIndex = steps.findIndex(step => step.path === path);
    const targetPart = parts.find(p => targetIndex >= p.range[0] && targetIndex <= p.range[1]);

    if (targetPart.id !== currentPart.id) {
       // Preventing jumping to other parts via stepper click
       return; 
    }

    const usn = localStorage.getItem('student_usn');
    if (!usn) return;
    navigate(path);
  };

  const partSteps = steps.slice(currentPart.range[0], currentPart.range[1] + 1);
  const activeStepInPart = activeStepIndex - currentPart.range[0];

  return (
    <Box width="100%" py={6} px={8} mb={4} bg={bg} shadow="sm">
      <VStack spacing={4} align="start" mb={6}>
        <Badge colorScheme="yellow" fontSize="sm" px={2} rounded="md">
          PART {currentPart.id}
        </Badge>
        <Text fontSize="2xl" fontWeight="bold" color="gray.700">
          {currentPart.name}
        </Text>
      </VStack>

      <Stepper index={activeStepInPart} size="md" colorScheme="yellow">
        {partSteps.map((step, index) => (
          <Step key={index} onClick={() => handleStepClick(step.path)} style={{ cursor: 'pointer' }}>
            <StepIndicator>
              <StepStatus
                complete={<StepIcon />}
                incomplete={<StepNumber />}
                active={<StepNumber />}
              />
            </StepIndicator>

            <Box flexShrink='0'>
              <StepTitle>{step.title}</StepTitle>
            </Box>

            <StepSeparator />
          </Step>
        ))}
      </Stepper>
    </Box>
  );
};

export default RegistrationStepper;
