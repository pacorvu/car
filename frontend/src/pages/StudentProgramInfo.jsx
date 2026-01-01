import React, { useState, useEffect } from 'react';
import { Box, Flex, Heading, Text, FormControl, FormLabel, Input, Button, Stack, useColorModeValue, useToast, SimpleGrid, Select } from '@chakra-ui/react';
import axios from 'axios';
import { useLocation, useNavigate } from 'react-router-dom';
import RegistrationStepper from '../components/RegistrationStepper';

const StudentProgramInfo = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const usn = location.state?.usn || localStorage.getItem('student_usn');

  const bg = useColorModeValue('gray.50', 'gray.800');
  const cardBg = useColorModeValue('white', 'gray.700');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({});
  const [lockedFields, setLockedFields] = useState({});

  useEffect(() => {
    const until = Number(localStorage.getItem('student_otp_verified_until') || 0);
    if (!until || Date.now() >= until) {
      toast({ title: 'Session expired', description: 'Please verify OTP again to continue.', status: 'warning', duration: 3000, isClosable: true });
      navigate('/student-register');
      return;
    }
    if (!usn) {
      toast({ title: 'Error', description: 'No USN provided. Please start from registration page.', status: 'error', duration: 3000, isClosable: true });
      navigate('/student-register');
      return;
    }
    setTimeout(() => {
      setLoading(true);
      axios.post('/student/program-info', { usn })
        .then((res) => {
          const data = res.data.program || {};
          setFormData(data);
          const locked = {};
          Object.keys(data).forEach(key => {
            if (data[key] !== null && data[key] !== '' && data[key] !== undefined) {
              locked[key] = true;
            }
          });
          setLockedFields(locked);
        })
        .catch((err) => {
          toast({ title: 'Error fetching details', description: err.response?.data?.error || err.message, status: 'error', duration: 3000, isClosable: true });
        })
        .finally(() => setLoading(false));
    }, 0);
  }, [usn, navigate, toast]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSaveNext = () => {
    setSaving(true);
    axios.put('/student/program-info', { usn, updates: formData })
      .then(() => {
        toast({ title: 'Details Saved', description: 'Program info updated.', status: 'success', duration: 2000, isClosable: true });
        navigate('/student-semester-academics', { state: { usn } });
      })
      .catch((err) => {
        toast({ title: 'Error saving details', description: err.response?.data?.error || err.message, status: 'error', duration: 3000, isClosable: true });
      })
      .finally(() => setSaving(false));
  };

  if (loading) {
    return (
      <Flex minH="100vh" align="center" justify="center">
        <Text>Loading details...</Text>
      </Flex>
    );
  }

  return (
    <Flex minH="100vh" align={'center'} justify={'center'} bg={bg} py={12} direction="column">
      <Box w="full" maxW="container.xl" px={6} mb={6}>
        <RegistrationStepper />
      </Box>
      <Stack spacing={8} mx={'auto'} maxW={'4xl'} w="full" px={6}>
        <Stack align={'center'}>
          <Heading fontSize={'3xl'} color="brand.dark">Program Information</Heading>
          <Text fontSize={'lg'} color={'gray.600'}>Verify your program and specialization</Text>
        </Stack>
        <Box rounded={'lg'} bg={cardBg} boxShadow={'lg'} p={8} borderTop="4px solid" borderColor="brand.gold">
          <Stack spacing={6}>
            <SimpleGrid columns={{ base: 1, md: 2 }} spacing={6}>
              <FormControl>
                <FormLabel>Program Name</FormLabel>
                <Input name="program_name" value={formData.program_name || ''} onChange={handleChange} isReadOnly={lockedFields.program_name} variant={lockedFields.program_name ? 'filled' : 'outline'} />
              </FormControl>
              <FormControl>
                <FormLabel>Specialization</FormLabel>
                <Input name="specialization_name" value={formData.specialization_name || ''} onChange={handleChange} isReadOnly={lockedFields.specialization_name} variant={lockedFields.specialization_name ? 'filled' : 'outline'} />
              </FormControl>
              <FormControl>
                <FormLabel>Year of Joining</FormLabel>
                <Input name="year_of_joining" value={formData.year_of_joining || ''} onChange={handleChange} isReadOnly={lockedFields.year_of_joining} variant={lockedFields.year_of_joining ? 'filled' : 'outline'} />
              </FormControl>
              <FormControl>
                <FormLabel>School</FormLabel>
                <Input name="school_name" value={formData.school_name || ''} onChange={handleChange} isReadOnly={lockedFields.school_name} variant={lockedFields.school_name ? 'filled' : 'outline'} />
              </FormControl>
            </SimpleGrid>
            <Flex gap={4}>
              <Button flex={1} variant="outline" size="lg" onClick={() => navigate('/student-profile-details', { state: { usn } })}>Previous</Button>
              <Button flex={1} size="lg" bg={'brand.dark'} color={'white'} _hover={{ bg: 'brand.gold' }} onClick={handleSaveNext} isLoading={saving}>Save & Next</Button>
            </Flex>
          </Stack>
        </Box>
      </Stack>
    </Flex>
  );
};

export default StudentProgramInfo;
