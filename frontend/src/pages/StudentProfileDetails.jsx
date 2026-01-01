import React, { useState, useEffect } from 'react';
import {
  Box,
  Flex,
  Heading,
  Text,
  FormControl,
  FormLabel,
  Input,
  Button,
  Stack,
  useColorModeValue,
  useToast,
  SimpleGrid,
  Select,
} from '@chakra-ui/react';
import axios from 'axios';
import { useLocation, useNavigate } from 'react-router-dom';
import RegistrationStepper from '../components/RegistrationStepper';
import { motion } from 'framer-motion';

const MotionBox = motion(Box);

const StudentPersonalDetails = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  
  // Hooks must be at the top level
  const bg = useColorModeValue('gray.50', 'gray.900');
  const cardBg = useColorModeValue('white', 'gray.800');
  const brandGold = '#d4aa61';
  const brandDark = '#1f363d';
  
  // State
  const [usn, setUsn] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({});
  const [lockedFields, setLockedFields] = useState({}); // Fields that came from DB
  const currentStep = 2;

  useEffect(() => {
    // Logic to retrieve USN from navigation state or local storage
    const stateUsn = location.state?.usn;
    const storedUsn = localStorage.getItem('student_usn');
    const finalUsn = stateUsn || storedUsn;

    if (!finalUsn) {
      toast({
        title: 'Error',
        description: 'No USN provided. Please start from registration page.',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
      navigate('/student-register');
      return;
    }
    
    setUsn(finalUsn);
    if (finalUsn) {
      localStorage.setItem('student_usn', finalUsn);
      fetchDetails(finalUsn);
    }
  }, []); // Run once on mount

  const fetchDetails = (currentUsn) => {
    setLoading(true);
    axios.post('/student/personal-details', { usn: currentUsn })
      .then((res) => {
        const data = res.data.student;
        // Map date_of_birth to dob
        if (data.date_of_birth && !data.dob) {
          data.dob = data.date_of_birth;
        }
        setFormData(data);
        
        // Lock fields that have values (non-empty strings/non-null)
        const locked = {};
        Object.keys(data).forEach(key => {
          if (key === 'gender') return; // Do not lock gender
          if (data[key] !== null && data[key] !== '' && data[key] !== undefined) {
            locked[key] = true;
          }
        });
        setLockedFields(locked);
      })
      .catch((err) => {
        toast({
          title: 'Error fetching details',
          description: err.response?.data?.error || err.message,
          status: 'error',
          duration: 3000,
          isClosable: true,
        });
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = () => {
    setSaving(true);
    
    // Check age > 15
    if (formData.dob) {
      const dobDate = new Date(formData.dob);
      const today = new Date();
      let age = today.getFullYear() - dobDate.getFullYear();
      const m = today.getMonth() - dobDate.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < dobDate.getDate())) {
        age--;
      }
      
      if (age <= 15) {
        toast({
          title: 'Invalid Date of Birth',
          description: 'Age must be greater than 15 years.',
          status: 'error',
          duration: 3000,
          isClosable: true,
        });
        setSaving(false);
        return;
      }
    }

    // Prepare updates
    const updates = { ...formData };
    if (updates.dob) {
      updates.date_of_birth = updates.dob;
    }

    axios.put('/student/personal-details', { usn, updates })
      .then((res) => {
        toast({
          title: 'Details Saved',
          description: 'Personal details verified/updated.',
          status: 'success',
          duration: 2000,
          isClosable: true,
        });
        // Navigate to next page
        setTimeout(() => {
          navigate('/student-communication-details', { state: { usn } });
        }, 1500);
      })
      .catch((err) => {
        toast({
          title: 'Error saving details',
          description: err.response?.data?.error || err.message,
          status: 'error',
          duration: 3000,
          isClosable: true,
        });
      })
      .finally(() => {
        setSaving(false);
      });
  };

  // Field helper
  const renderField = (label, name, type = 'text', options = null, optional = false) => {
    const isLocked = lockedFields[name];
    
    return (
      <FormControl id={name} isRequired={!isLocked && !optional}>
        <FormLabel>
          {label}
          {optional && <Text as="span" fontSize="xs" color="gray.500" ml={1}>(Optional)</Text>}
        </FormLabel>
        {options ? (
          <Select
            name={name}
            value={formData[name] || ''}
            onChange={handleChange}
            isDisabled={isLocked}
            placeholder={`Select ${label}`}
          >
            {options.map(opt => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </Select>
        ) : (
          <Input
            type={type}
            name={name}
            value={formData[name] || ''}
            onChange={handleChange}
            isReadOnly={isLocked}
            variant={isLocked ? 'filled' : 'outline'}
            bg={isLocked ? 'gray.100' : 'white'}
            placeholder={`Enter ${label}`}
          />
        )}
      </FormControl>
    );
  };

  if (loading) {
    return (
      <Flex minH="100vh" align="center" justify="center">
        <Text>Loading details...</Text>
      </Flex>
    );
  }

  return (
    <Flex
      minH="100vh"
      direction="column"
      bg={bg}
      overflow="hidden"
    >
      <RegistrationStepper currentStep={currentStep} />

      <Flex 
        flex="1" 
        align="center" 
        justify="center" 
        p={8}
        position="relative"
      >
        <MotionBox
          w="full"
          maxW="6xl"
          bg={cardBg}
          rounded="3xl"
          p={12}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ 
            opacity: 1, 
            scale: 1,
            boxShadow: [
              `0 20px 50px -12px ${brandDark}20`,
              `0 20px 50px -12px ${brandGold}30`,
              `0 20px 50px -12px ${brandDark}20`
            ]
          }}
          transition={{ 
            opacity: { duration: 0.5 },
            scale: { duration: 0.5 },
            boxShadow: { duration: 3, repeat: Infinity, ease: "easeInOut" }
          }}
          borderTop={`6px solid ${brandGold}`}
        >
          <Stack spacing={8} align="center" w="full">
            <Stack align="center" spacing={2}>
              <Heading 
                fontSize="4xl" 
                color={brandDark} 
                fontWeight="800"
                letterSpacing="tight"
              >
                Personal Details
              </Heading>
              <Text fontSize="xl" color="gray.500">
                Review existing data and fill in missing fields.
              </Text>
            </Stack>
            
            <Box w="full">
              <Stack spacing={6}>
                <SimpleGrid columns={{ base: 1, md: 2 }} spacing={8}>
                  {renderField('Full Name', 'full_name')}
                  {renderField('USN', 'usn')}
                  {renderField('Date of Birth', 'dob', 'date')}
                  {renderField('Gender', 'gender', 'text', ['MALE', 'FEMALE', 'OTHER'])}
                  {renderField('Blood Group', 'blood_group', 'text', ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'])}
                </SimpleGrid>
                
                <Button
                  mt={8}
                  w="full"
                  h="16"
                  fontSize="xl"
                  bg={brandDark}
                  color="white"
                  _hover={{
                    bg: brandGold,
                    transform: 'translateY(-2px)',
                    boxShadow: 'lg',
                  }}
                  onClick={handleSave}
                  isLoading={saving}
                  rounded="xl"
                  fontWeight="bold"
                >
                  Save & Next
                </Button>
              </Stack>
            </Box>
          </Stack>
        </MotionBox>
      </Flex>
    </Flex>
  );
};

export default StudentPersonalDetails;
