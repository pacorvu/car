import React, { useState, useEffect } from 'react';
import { Box, Flex, Heading, Text, FormControl, FormLabel, Input, Button, Stack, useColorModeValue, useToast, SimpleGrid } from '@chakra-ui/react';
import axios from 'axios';
import { useLocation, useNavigate } from 'react-router-dom';
import RegistrationStepper from '../components/RegistrationStepper';

const StudentSemesterAcademics = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const usn = location.state?.usn || localStorage.getItem('student_usn');

  const bg = useColorModeValue('gray.50', 'gray.800');
  const cardBg = useColorModeValue('white', 'gray.700');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [semesters, setSemesters] = useState([]);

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
      axios.post('/student/semester-academics', { usn })
        .then((res) => {
          const data = Array.isArray(res.data.semesters) ? res.data.semesters : [];
          setSemesters(data);
        })
        .catch((err) => {
          toast({ title: 'Error fetching details', description: err.response?.data?.error || err.message, status: 'error', duration: 3000, isClosable: true });
        })
        .finally(() => setLoading(false));
    }, 0);
  }, [usn, navigate, toast]);

  const addSemester = () => {
    setSemesters(prev => [...prev, { semester_number: '', sgpa: '', credits_earned: '' }]);
  };

  const updateSemester = (index, field, value) => {
    setSemesters(prev => prev.map((s, i) => i === index ? { ...s, [field]: value } : s));
  };

  const handleSaveNext = () => {
    setSaving(true);
    axios.put('/student/semester-academics', { usn, semesters })
      .then(() => {
        toast({ title: 'Details Saved', description: 'Semester academics updated.', status: 'success', duration: 2000, isClosable: true });
        navigate('/student-internships', { state: { usn } });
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
          <Heading fontSize={'3xl'} color="brand.dark">Semester Academics</Heading>
          <Text fontSize={'lg'} color={'gray.600'}>Add or update per-semester performance</Text>
        </Stack>
        <Box rounded={'lg'} bg={cardBg} boxShadow={'lg'} p={8} borderTop="4px solid" borderColor="brand.gold">
          <Stack spacing={6}>
            <Button onClick={addSemester} variant="outline" alignSelf="flex-start">Add Semester</Button>
            {semesters.map((sem, idx) => (
              <SimpleGrid key={idx} columns={{ base: 1, md: 3 }} spacing={6}>
                <FormControl>
                  <FormLabel>Semester</FormLabel>
                  <Input value={sem.semester_number || ''} onChange={(e) => updateSemester(idx, 'semester_number', e.target.value)} />
                </FormControl>
                <FormControl>
                  <FormLabel>SGPA</FormLabel>
                  <Input value={sem.sgpa || ''} onChange={(e) => updateSemester(idx, 'sgpa', e.target.value)} />
                </FormControl>
                <FormControl>
                  <FormLabel>Credits Earned</FormLabel>
                  <Input value={sem.credits_earned || ''} onChange={(e) => updateSemester(idx, 'credits_earned', e.target.value)} />
                </FormControl>
              </SimpleGrid>
            ))}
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

export default StudentSemesterAcademics;
