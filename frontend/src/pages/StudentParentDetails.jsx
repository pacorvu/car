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
  Divider,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
} from '@chakra-ui/react';
import axios from 'axios';
import { useLocation, useNavigate } from 'react-router-dom';
import RegistrationStepper from '../components/RegistrationStepper';

const StudentParentDetails = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  
  const usn = location.state?.usn;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Structure: { Father: { ... }, Mother: { ... }, Guardian: { ... } }
  const [parentsData, setParentsData] = useState({
    Father: {},
    Mother: {},
    Guardian: {}
  });
  
  const [lockedFields, setLockedFields] = useState({
    Father: {},
    Mother: {},
    Guardian: {}
  });

  const [tabIndex, setTabIndex] = useState(0);

  const bg = useColorModeValue('gray.50', 'gray.800');
  const cardBg = useColorModeValue('white', 'gray.700');

  function fetchDetails() {
    axios.post('/student/parent-details', { usn })
      .then((res) => {
        const fetchedParents = res.data.parents || {};
        
        // Merge with default structure to ensure keys exist
        const newParentsData = {
          Father: fetchedParents.Father || {},
          Mother: fetchedParents.Mother || {},
          Guardian: fetchedParents.Guardian || {}
        };
        
        // Calculate locked fields
        const newLockedFields = {
          Father: {},
          Mother: {},
          Guardian: {}
        };

        ['Father', 'Mother', 'Guardian'].forEach(type => {
          const data = newParentsData[type];
          Object.keys(data).forEach(key => {
            // Lock if value exists and is not empty
            if (data[key] !== null && data[key] !== '' && data[key] !== undefined) {
              newLockedFields[type][key] = true;
            }
          });
        });

        setParentsData(newParentsData);
        setLockedFields(newLockedFields);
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
  }

  useEffect(() => {
    const until = Number(localStorage.getItem('student_otp_verified_until') || 0);
    if (!until || Date.now() >= until) {
      toast({
        title: 'Session expired',
        description: 'Please verify OTP again to continue.',
        status: 'warning',
        duration: 3000,
        isClosable: true,
      });
      navigate('/student-register');
      return;
    }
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
  }, [usn, navigate, toast]);


  const handleChange = (parentType, field, value) => {
    setParentsData(prev => ({
      ...prev,
      [parentType]: {
        ...prev[parentType],
        [field]: value
      }
    }));
  };

  const handleSingleSave = (type) => {
    setSaving(true);
    const data = parentsData[type];
    
    // Check if empty
    const hasData = Object.values(data).some(val => val !== '' && val !== null);
    if (!hasData) {
        toast({ title: `Please fill ${type} details`, status: 'warning' });
        setSaving(false);
        return;
    }

    axios.put('/student/parent-details', { 
        usn, 
        parentType: type,
        updates: data 
    })
    .then(() => {
        toast({ title: `${type} details saved`, status: 'success' });
        // Auto move to next tab
        if (type === 'Father') setTabIndex(1);
        else if (type === 'Mother') setTabIndex(2);
    })
    .catch(err => {
        toast({ title: 'Error saving', description: err.message, status: 'error' });
    })
    .finally(() => setSaving(false));
  };

  const handleSaveNext = () => {
    setSaving(true);
    
    // Check if at least one parent is filled
    const hasAnyData = ['Father', 'Mother', 'Guardian'].some(type => {
        const data = parentsData[type];
        return Object.values(data).some(val => val !== '' && val !== null);
    });

    if (!hasAnyData) {
        toast({ title: 'Please fill at least one parent/guardian details', status: 'error' });
        setSaving(false);
        return;
    }
    
    const promises = [];
    ['Father', 'Mother', 'Guardian'].forEach(type => {
      const data = parentsData[type];
      const hasData = Object.values(data).some(val => val !== '' && val !== null);
      
      if (hasData) {
        promises.push(axios.put('/student/parent-details', { 
          usn, 
          parentType: type,
          updates: data 
        }));
      }
    });

    Promise.all(promises)
      .then(() => {
        toast({
          title: 'Details Saved',
          description: 'Parent details updated successfully.',
          status: 'success',
          duration: 2000,
          isClosable: true,
        });
        navigate('/student-education-details', { state: { usn } });
      })
      .catch((err) => {
        toast({
          title: 'Error saving details',
          description: err.response?.data?.error || 'Failed to save some details',
          status: 'error',
          duration: 3000,
          isClosable: true,
        });
      })
      .finally(() => {
        setSaving(false);
      });
  };

  const renderParentForm = (type) => {
    const data = parentsData[type];
    const locked = lockedFields[type];
    
    return (
      <Stack spacing={4}>
        <SimpleGrid columns={{ base: 1, md: 2 }} spacing={6}>
          <FormControl isRequired={type !== 'Guardian'}>
            <FormLabel>Name</FormLabel>
            <Input
              value={data.name || ''}
              onChange={(e) => handleChange(type, 'name', e.target.value)}
              isReadOnly={locked.name}
              variant={locked.name ? 'filled' : 'outline'}
              bg={locked.name ? 'gray.100' : 'white'}
            />
          </FormControl>
          
          <FormControl>
            <FormLabel>Occupation</FormLabel>
            <Input
              value={data.occupation || ''}
              onChange={(e) => handleChange(type, 'occupation', e.target.value)}
              isReadOnly={locked.occupation}
              variant={locked.occupation ? 'filled' : 'outline'}
              bg={locked.occupation ? 'gray.100' : 'white'}
            />
          </FormControl>

          <FormControl>
            <FormLabel>Organisation</FormLabel>
            <Input
              value={data.organisation || ''}
              onChange={(e) => handleChange(type, 'organisation', e.target.value)}
              isReadOnly={locked.organisation}
              variant={locked.organisation ? 'filled' : 'outline'}
              bg={locked.organisation ? 'gray.100' : 'white'}
            />
          </FormControl>

          <FormControl>
            <FormLabel>Email</FormLabel>
            <Input
              type="email"
              value={data.email || ''}
              onChange={(e) => handleChange(type, 'email', e.target.value)}
              isReadOnly={locked.email}
              variant={locked.email ? 'filled' : 'outline'}
              bg={locked.email ? 'gray.100' : 'white'}
            />
          </FormControl>

          <FormControl>
            <FormLabel>Phone Number</FormLabel>
            <Flex gap={2}>
              <Box w="100px">
                <Input
                  value={data.phone_country_code || '+91'}
                  onChange={(e) => {
                    if (e.target.value.length <= 4) {
                      handleChange(type, 'phone_country_code', e.target.value);
                    }
                  }}
                  isReadOnly={locked.phone_country_code}
                  variant={locked.phone_country_code ? 'filled' : 'outline'}
                  bg={locked.phone_country_code ? 'gray.100' : 'white'}
                  placeholder="+91"
                />
                <Text fontSize="xs" color="gray.500" mt={1}>Code</Text>
              </Box>
              <Box flex={1}>
                <Input
                  type="tel"
                  value={data.phone_number || ''}
                  onChange={(e) => handleChange(type, 'phone_number', e.target.value)}
                  isReadOnly={locked.phone_number}
                  variant={locked.phone_number ? 'filled' : 'outline'}
                  bg={locked.phone_number ? 'gray.100' : 'white'}
                  placeholder="Enter Phone Number"
                />
                <Text fontSize="xs" color="gray.500" mt={1}>Number</Text>
              </Box>
            </Flex>
          </FormControl>
          <Button
            mt={4}
            colorScheme="blue"
            onClick={() => handleSingleSave(type)}
            isLoading={saving}
          >
            Save {type} Details
          </Button>
        </SimpleGrid>
      </Stack>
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
      align={'center'}
      justify={'center'}
      bg={bg}
      py={12}
      direction="column"
    >
      <Box w="full" maxW="container.xl" px={6} mb={6}>
        <RegistrationStepper />
      </Box>
      <Stack spacing={8} mx={'auto'} maxW={'4xl'} w="full" px={6}>
        <Stack align={'center'}>
          <Heading fontSize={'3xl'} color="brand.dark">Parent Details</Heading>
          <Text fontSize={'lg'} color={'gray.600'}>
            Please provide details for your parents/guardian.
          </Text>
        </Stack>
        
        <Box
          rounded={'lg'}
          bg={cardBg}
          boxShadow={'lg'}
          p={8}
          borderTop="4px solid"
          borderColor="brand.gold"
        >
          <Tabs variant="enclosed" colorScheme="blue" index={tabIndex} onChange={(index) => setTabIndex(index)}>
            <TabList>
              <Tab>Father</Tab>
              <Tab>Mother</Tab>
              <Tab>Guardian</Tab>
            </TabList>
            <TabPanels>
              <TabPanel>
                {renderParentForm('Father')}
              </TabPanel>
              <TabPanel>
                {renderParentForm('Mother')}
              </TabPanel>
              <TabPanel>
                {renderParentForm('Guardian')}
              </TabPanel>
            </TabPanels>
          </Tabs>

          <Stack spacing={10} pt={6}>
            <Flex gap={4}>
              <Button
                flex={1}
                variant="outline"
                size="lg"
                onClick={() => navigate('/student-personal-details')}
              >
                Previous
              </Button>
              <Button
                flex={1}
                loadingText="Saving"
                size="lg"
                bg={'brand.dark'}
                color={'white'}
                _hover={{
                  bg: 'brand.gold',
                }}
                onClick={handleSaveNext}
                isLoading={saving}
              >
                Save & Next
              </Button>
            </Flex>
          </Stack>
        </Box>
      </Stack>
    </Flex>
  );
};

export default StudentParentDetails;
