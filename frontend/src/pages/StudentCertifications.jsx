import React, { useState, useEffect } from 'react';
import { Box, Flex, Heading, Text, FormControl, FormLabel, Input, Button, Stack, useColorModeValue, useToast, SimpleGrid } from '@chakra-ui/react';
import axios from 'axios';
import { useLocation, useNavigate } from 'react-router-dom';
import RegistrationStepper from '../components/RegistrationStepper';

const StudentCertifications = () => {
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
      axios.post('/student/certifications', { usn })
        .then((res) => {
          const data = Array.isArray(res.data.certifications) ? res.data.certifications : [];
          setItems(data);
        })
        .catch((err) => {
          toast({ title: 'Error fetching details', description: err.response?.data?.error || err.message, status: 'error', duration: 3000, isClosable: true });
        })
        .finally(() => setLoading(false));
    }, 0);
  }, [usn, navigate, toast]);

  const addItem = () => {
    setItems(prev => [...prev, { title: '', provider: '', date: '', credential_id: '' }]);
  };

  const updateItem = (index, field, value) => {
    setItems(prev => prev.map((s, i) => i === index ? { ...s, [field]: value } : s));
  };

  const handleSaveNext = () => {
    setSaving(true);
    axios.put('/student/certifications', { usn, certifications: items })
      .then(() => {
        toast({ title: 'Details Saved', description: 'Certifications updated.', status: 'success', duration: 2000, isClosable: true });
        navigate('/student-activities', { state: { usn } });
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
          <Heading fontSize={'3xl'} color="brand.dark">Certifications</Heading>
          <Text fontSize={'lg'} color={'gray.600'}>Add your certifications</Text>
        </Stack>
        <Box rounded={'lg'} bg={cardBg} boxShadow={'lg'} p={8} borderTop="4px solid" borderColor="brand.gold">
          <Stack spacing={6}>
            <Button onClick={addItem} variant="outline" alignSelf="flex-start">Add Certification</Button>
            {items.map((it, idx) => (
              <SimpleGrid key={idx} columns={{ base: 1, md: 2 }} spacing={6}>
                <FormControl>
                  <FormLabel>Title</FormLabel>
                  <Input value={it.title || ''} onChange={(e) => updateItem(idx, 'title', e.target.value)} />
                </FormControl>
                <FormControl>
                  <FormLabel>Provider</FormLabel>
                  <Input value={it.provider || ''} onChange={(e) => updateItem(idx, 'provider', e.target.value)} />
                </FormControl>
                <FormControl>
                  <FormLabel>Date</FormLabel>
                  <Input value={it.date || ''} onChange={(e) => updateItem(idx, 'date', e.target.value)} />
                </FormControl>
                <FormControl>
                  <FormLabel>Credential ID</FormLabel>
                  <Input value={it.credential_id || ''} onChange={(e) => updateItem(idx, 'credential_id', e.target.value)} />
                </FormControl>
              </SimpleGrid>
            ))}
            <Flex gap={4}>
              <Button flex={1} variant="outline" size="lg" onClick={() => navigate('/student-publications', { state: { usn } })}>Previous</Button>
              <Button flex={1} size="lg" bg={'brand.dark'} color={'white'} _hover={{ bg: 'brand.gold' }} onClick={handleSaveNext} isLoading={saving}>Save & Next</Button>
            </Flex>
          </Stack>
        </Box>
      </Stack>
    </Flex>
  );
};

export default StudentCertifications;
