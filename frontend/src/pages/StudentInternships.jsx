import React, { useState, useEffect } from 'react';
import { Box, Flex, Heading, Text, FormControl, FormLabel, Input, Button, Stack, useColorModeValue, useToast, SimpleGrid, Textarea } from '@chakra-ui/react';
import axios from 'axios';
import { useLocation, useNavigate } from 'react-router-dom';
import RegistrationStepper from '../components/RegistrationStepper';

const StudentInternships = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const usn = location.state?.usn || localStorage.getItem('student_usn');

  const bg = useColorModeValue('gray.50', 'gray.800');
  const cardBg = useColorModeValue('white', 'gray.700');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [items, setItems] = useState([]);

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
      axios.post('/student/internships', { usn })
        .then((res) => {
          const data = Array.isArray(res.data.internships) ? res.data.internships : [];
          setItems(data);
        })
        .catch((err) => {
          toast({ title: 'Error fetching details', description: err.response?.data?.error || err.message, status: 'error', duration: 3000, isClosable: true });
        })
        .finally(() => setLoading(false));
    }, 0);
  }, [usn, navigate, toast]);

  const addItem = () => {
    setItems(prev => [...prev, { organisation: '', role: '', start_date: '', end_date: '', description: '' }]);
  };

  const updateItem = (index, field, value) => {
    setItems(prev => prev.map((s, i) => i === index ? { ...s, [field]: value } : s));
  };

  const handleSaveNext = () => {
    setSaving(true);
    axios.put('/student/internships', { usn, internships: items })
      .then(() => {
        toast({ title: 'Details Saved', description: 'Internships updated.', status: 'success', duration: 2000, isClosable: true });
        navigate('/student-trainings', { state: { usn } });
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
          <Heading fontSize={'3xl'} color="brand.dark">Internships</Heading>
          <Text fontSize={'lg'} color={'gray.600'}>Add your internships</Text>
        </Stack>
        <Box rounded={'lg'} bg={cardBg} boxShadow={'lg'} p={8} borderTop="4px solid" borderColor="brand.gold">
          <Stack spacing={6}>
            <Button onClick={addItem} variant="outline" alignSelf="flex-start">Add Internship</Button>
            {items.map((it, idx) => (
              <SimpleGrid key={idx} columns={{ base: 1, md: 2 }} spacing={6}>
                <FormControl>
                  <FormLabel>Organisation</FormLabel>
                  <Input value={it.organisation || ''} onChange={(e) => updateItem(idx, 'organisation', e.target.value)} />
                </FormControl>
                <FormControl>
                  <FormLabel>Role</FormLabel>
                  <Input value={it.role || ''} onChange={(e) => updateItem(idx, 'role', e.target.value)} />
                </FormControl>
                <FormControl>
                  <FormLabel>Start Date</FormLabel>
                  <Input value={it.start_date || ''} onChange={(e) => updateItem(idx, 'start_date', e.target.value)} />
                </FormControl>
                <FormControl>
                  <FormLabel>End Date</FormLabel>
                  <Input value={it.end_date || ''} onChange={(e) => updateItem(idx, 'end_date', e.target.value)} />
                </FormControl>
                <FormControl gridColumn={{ md: '1 / span 2' }}>
                  <FormLabel>Description</FormLabel>
                  <Textarea value={it.description || ''} onChange={(e) => updateItem(idx, 'description', e.target.value)} rows={3} />
                </FormControl>
              </SimpleGrid>
            ))}
            <Flex gap={4}>
              <Button flex={1} variant="outline" size="lg" onClick={() => navigate('/student-semester-academics', { state: { usn } })}>Previous</Button>
              <Button flex={1} size="lg" bg={'brand.dark'} color={'white'} _hover={{ bg: 'brand.gold' }} onClick={handleSaveNext} isLoading={saving}>Save & Next</Button>
            </Flex>
          </Stack>
        </Box>
      </Stack>
    </Flex>
  );
};

export default StudentInternships;
