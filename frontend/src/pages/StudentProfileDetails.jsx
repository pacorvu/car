import React, { useState, useEffect } from 'react';
import {
  Box,
  Flex,
  Heading,
  Text,
  FormControl,
  FormLabel,
  Input,
  Textarea,
  Button,
  Stack,
  useColorModeValue,
  useToast,
  SimpleGrid,
  NumberInput,
  NumberInputField,
  NumberInputStepper,
  NumberIncrementStepper,
  NumberDecrementStepper,
} from '@chakra-ui/react';
import axios from 'axios';
import { useLocation, useNavigate } from 'react-router-dom';

const StudentProfileDetails = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  
  const usn = location.state?.usn;
  
  // Hooks must be at the top
  const bg = useColorModeValue('gray.50', 'gray.800');
  const cardBg = useColorModeValue('white', 'gray.700');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [profileData, setProfileData] = useState({});

  useEffect(() => {
    if (!usn) {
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
    
    fetchDetails();
  }, [usn]);

  const fetchDetails = () => {
    setLoading(true);
    axios.post('/student/profile-details', { usn })
      .then((res) => {
        setProfileData(res.data.profile || {});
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

  const handleChange = (field, value) => {
    setProfileData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSaveNext = () => {
    setSaving(true);
    
    axios.put('/student/profile-details', { 
        usn, 
        updates: profileData 
    })
    .then(() => {
        toast({
          title: 'Details Saved',
          description: 'Profile details updated successfully.',
          status: 'success',
          duration: 2000,
          isClosable: true,
        });
        // Navigate to next page (e.g., Projects/Internships if they exist later)
        // For now, maybe just stay or go to dashboard?
        // User mentioned "too many pending tables", so we might need a menu or next step.
        // I'll keep it on this page or navigate to a dashboard placeholder if needed.
        // But usually there is a 'Next' flow.
        // Let's assume for now we just save. Or maybe navigate to home?
        // The user said "u just cant skip and go", implying there are more tables.
        // I will assume for now this is the step I was asked to do.
    })
    .catch((err) => {
        toast({
          title: 'Error saving details',
          description: err.response?.data?.error || 'Failed to save details',
          status: 'error',
          duration: 3000,
          isClosable: true,
        });
    })
    .finally(() => {
        setSaving(false);
    });
  };

  return (
    <Box minH="100vh" bg={bg} py={12} px={{ base: 4, lg: 8 }}>
      <Stack spacing={8} mx="auto" maxW="4xl">
        <Stack align="center">
          <Heading fontSize="4xl">Student Profile Details</Heading>
          <Text fontSize="lg" color={'gray.600'}>
            Enter your professional summary and objectives
          </Text>
        </Stack>

        <Box rounded="lg" bg={cardBg} boxShadow="lg" p={8}>
          <Stack spacing={6}>
            <FormControl>
              <FormLabel>Brief Summary</FormLabel>
              <Textarea
                placeholder="Brief summary of your profile..."
                value={profileData.brief_summary || ''}
                onChange={(e) => handleChange('brief_summary', e.target.value)}
                rows={4}
              />
            </FormControl>

            <FormControl>
              <FormLabel>Key Expertise</FormLabel>
              <Textarea
                placeholder="List your key areas of expertise..."
                value={profileData.key_expertise || ''}
                onChange={(e) => handleChange('key_expertise', e.target.value)}
                rows={3}
              />
            </FormControl>

            <FormControl>
              <FormLabel>Hobbies & Interests</FormLabel>
              <Textarea
                placeholder="Your hobbies and interests..."
                value={profileData.hobbies_interests || ''}
                onChange={(e) => handleChange('hobbies_interests', e.target.value)}
                rows={3}
              />
            </FormControl>

            <FormControl>
              <FormLabel>Career Objective</FormLabel>
              <Textarea
                placeholder="Your career objectives..."
                value={profileData.career_objective || ''}
                onChange={(e) => handleChange('career_objective', e.target.value)}
                rows={3}
              />
            </FormControl>

            <SimpleGrid columns={{ base: 1, md: 2 }} spacing={6}>
              <FormControl>
                <FormLabel>Dream Package (LPA)</FormLabel>
                <NumberInput
                  min={0}
                  precision={2}
                  step={0.5}
                  value={profileData.dream_package || ''}
                  onChange={(val) => handleChange('dream_package', val)}
                >
                  <NumberInputField />
                  <NumberInputStepper>
                    <NumberIncrementStepper />
                    <NumberDecrementStepper />
                  </NumberInputStepper>
                </NumberInput>
              </FormControl>

              <FormControl>
                <FormLabel>Dream Company</FormLabel>
                <Input
                  placeholder="e.g. Google, Microsoft"
                  value={profileData.dream_company || ''}
                  onChange={(e) => handleChange('dream_company', e.target.value)}
                />
              </FormControl>
            </SimpleGrid>

            <Stack spacing={10} pt={2}>
              <Button
                loadingText="Saving"
                size="lg"
                bg={'blue.400'}
                color={'white'}
                _hover={{
                  bg: 'blue.500',
                }}
                onClick={handleSaveNext}
                isLoading={saving}
              >
                Save Profile Details
              </Button>
            </Stack>
          </Stack>
        </Box>
      </Stack>
    </Box>
  );
};

export default StudentProfileDetails;
