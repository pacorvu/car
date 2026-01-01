import React, { useState, useEffect } from 'react';
import { Box, Flex, Heading, Text, FormControl, FormLabel, Input, Button, Stack, useColorModeValue, useToast, SimpleGrid, Textarea } from '@chakra-ui/react';
import axios from 'axios';
import { useLocation, useNavigate } from 'react-router-dom';
import RegistrationStepper from '../components/RegistrationStepper';

const StudentActivities = () => {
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
      axios.post('/student/activities', { usn })
        .then((res) => {
          const data = Array.isArray(res.data.activities) ? res.data.activities : [];
          setItems(data);
        })
        .catch((err) => {
          toast({ title: 'Error fetching details', description: err.response?.data?.error || err.message, status: 'error', duration: 3000, isClosable: true });
        })
        .finally(() => setLoading(false));
    }, 0);
  }, [usn, navigate, toast]);

  const addItem = () => {
    setItems(prev => [...prev, { activity_name: '', activity_type: '', role: '', organization: '', start_date: '', achievements: '', proof_document: '' }]);
  };

  const updateItem = (index, field, value) => {
    setItems(prev => prev.map((s, i) => i === index ? { ...s, [field]: value } : s));
  };

  const handleSaveNext = () => {
    setSaving(true);
    axios.put('/student/activities', { usn, activities: items })
      .then(() => {
        toast({ title: 'Details Saved', description: 'Activities updated. Registration steps completed.', status: 'success', duration: 2500, isClosable: true });
        navigate('/student-register', { state: { usn } });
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
          <Heading fontSize={'3xl'} color="brand.dark">Extra-Curricular Activities</Heading>
          <Text fontSize={'lg'} color={'gray.600'}>Add your activities and achievements</Text>
        </Stack>
        <Box rounded={'lg'} bg={cardBg} boxShadow={'lg'} p={8} borderTop="4px solid" borderColor="brand.gold">
          <Stack spacing={6}>
            <Button onClick={addItem} variant="outline" alignSelf="flex-start">Add Activity</Button>
            {items.map((it, idx) => (
              <SimpleGrid key={idx} columns={{ base: 1, md: 2 }} spacing={6}>
                <FormControl>
                  <FormLabel>Activity</FormLabel>
                  <Input value={it.activity_name || ''} onChange={(e) => updateItem(idx, 'activity_name', e.target.value)} />
                </FormControl>
                <FormControl>
                  <FormLabel>Type</FormLabel>
                  <Input value={it.activity_type || ''} onChange={(e) => updateItem(idx, 'activity_type', e.target.value)} />
                </FormControl>
                <FormControl>
                  <FormLabel>Role</FormLabel>
                  <Input value={it.role || ''} onChange={(e) => updateItem(idx, 'role', e.target.value)} />
                </FormControl>
                <FormControl>
                  <FormLabel>Organization</FormLabel>
                  <Input value={it.organization || ''} onChange={(e) => updateItem(idx, 'organization', e.target.value)} />
                </FormControl>
                <FormControl>
                  <FormLabel>Start Date</FormLabel>
                  <Input value={it.start_date || ''} onChange={(e) => updateItem(idx, 'start_date', e.target.value)} />
                </FormControl>
                <FormControl>
                  <FormLabel>Achievements</FormLabel>
                  <Textarea value={it.achievements || ''} onChange={(e) => updateItem(idx, 'achievements', e.target.value)} />
                </FormControl>
                <FormControl>
                  <FormLabel>Proof (URL)</FormLabel>
                  <Input value={it.proof_document || ''} onChange={(e) => updateItem(idx, 'proof_document', e.target.value)} placeholder="https://..." />
                </FormControl>
              </SimpleGrid>
            ))}
            <Flex gap={4}>
              <Button flex={1} variant="outline" size="lg" onClick={() => navigate('/student-certifications', { state: { usn } })}>Previous</Button>
              <Button flex={1} size="lg" bg={'brand.dark'} color={'white'} _hover={{ bg: 'brand.gold' }} onClick={handleSaveNext} isLoading={saving}>Save & Finish</Button>
            </Flex>
          </Stack>
        </Box>
      </Stack>
    </Flex>
  );
};

export default StudentActivities;
