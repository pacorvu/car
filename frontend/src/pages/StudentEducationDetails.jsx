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
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  NumberInput,
  NumberInputField,
  NumberInputStepper,
  NumberIncrementStepper,
  NumberDecrementStepper,
} from '@chakra-ui/react';
import axios from 'axios';
import { useLocation, useNavigate } from 'react-router-dom';
import RegistrationStepper from '../components/RegistrationStepper';

const StudentEducationDetails = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  
  const usn = location.state?.usn;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tabIndex, setTabIndex] = useState(0);
  
  // Hooks must be at the top level
  const bg = useColorModeValue('gray.50', 'gray.800');
  const cardBg = useColorModeValue('white', 'gray.700');

  // Data structure: { '10TH': {}, '12TH': {}, 'DIPLOMA': {} }
  const [educationData, setEducationData] = useState({
    '10TH': {},
    '12TH': {},
    'DIPLOMA': {}
  });

  const [lockedFields, setLockedFields] = useState({
    '10TH': {},
    '12TH': {},
    'DIPLOMA': {}
  });

  function fetchDetails() {
    axios.post('/student/education-details', { usn })
      .then((res) => {
        const fetchedData = res.data.education || [];
        
        const newData = {
          '10TH': {},
          '12TH': {},
          'DIPLOMA': {}
        };
        
        const newLocked = {
          '10TH': {},
          '12TH': {},
          'DIPLOMA': {}
        };

        fetchedData.forEach(item => {
          if (newData[item.education_level]) {
            newData[item.education_level] = item;
            
            // Calculate locks
            Object.keys(item).forEach(key => {
              if (item[key] !== null && item[key] !== '' && item[key] !== undefined) {
                newLocked[item.education_level][key] = true;
              }
            });
          }
        });

        setEducationData(newData);
        setLockedFields(newLocked);
      })
      .catch((err) => {
        toast({ title: 'Error fetching details', description: err.message, status: 'error' });
      })
      .finally(() => setLoading(false));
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
        description: 'No USN provided.',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
      navigate('/student-register');
      return;
    }
    fetchDetails();
  }, [usn, navigate, toast]);


  const handleChange = (level, field, value) => {
    setEducationData(prev => ({
      ...prev,
      [level]: {
        ...prev[level],
        [field]: value
      }
    }));
  };

  const handleSingleSave = (level) => {
    const data = educationData[level];
    const hasData = Object.values(data).some(val => val !== '' && val !== null);

    if (!hasData) {
      toast({ title: 'No data to save', status: 'warning' });
      return;
    }

    // Validation for 10th
    if (level === '10TH') {
      if (!data.institute_name || !data.year_of_passing || !data.result) {
        toast({ title: 'Please fill required fields for 10th', status: 'warning' });
        return;
      }
    }
    
    // Check max score
    if (data.result_type === 'CGPA' && parseFloat(data.result) > 10) {
        toast({ title: 'CGPA cannot be greater than 10', status: 'error' });
        return;
    }
    if (data.result_type === 'PERCENTAGE' && parseFloat(data.result) > 100) {
        toast({ title: 'Percentage cannot be greater than 100', status: 'error' });
        return;
    }

    setSaving(true);
    axios.put('/student/education-details', {
      usn,
      educationLevel: level,
      updates: data
    })
    .then(() => {
      toast({ title: `${level} details saved`, status: 'success' });
      // Move to next tab logic
      if (level === '10TH') setTabIndex(1);
      if (level === '12TH') setTabIndex(2);
    })
    .catch(err => {
      toast({ title: 'Error saving', description: err.response?.data?.error, status: 'error' });
    })
    .finally(() => setSaving(false));
  };

  const handleSaveNext = () => {
    // Check 10th is compulsory
    const tenthData = educationData['10TH'];
    const is10thLocked = Object.keys(lockedFields['10TH']).length > 0;
    const has10thData = Object.values(tenthData).some(val => val !== '' && val !== null);

    if (!is10thLocked) {
        if (!has10thData) {
            toast({ title: 'Class 10th details are compulsory', status: 'error' });
            return;
        }
        // Validate required fields for 10th if not locked
        if (!tenthData.institute_name || !tenthData.year_of_passing || !tenthData.result) {
            toast({ title: 'Please fill all required fields for Class 10th', status: 'error' });
            return;
        }
    }

    // Check 12th OR Diploma
    const twelfthData = educationData['12TH'];
    const diplomaData = educationData['DIPLOMA'];
    
    const is12thLocked = Object.keys(lockedFields['12TH']).length > 0;
    const isDiplomaLocked = Object.keys(lockedFields['DIPLOMA']).length > 0;

    const has12thData = Object.values(twelfthData).some(val => val !== '' && val !== null);
    const hasDiplomaData = Object.values(diplomaData).some(val => val !== '' && val !== null);

    if (!is12thLocked && !isDiplomaLocked && !has12thData && !hasDiplomaData) {
      toast({ title: 'Either Class 12th or Diploma is required', status: 'warning' });
      return;
    }

    // Save all filled
    setSaving(true);
    const promises = [];
    ['10TH', '12TH', 'DIPLOMA'].forEach(level => {
      const data = educationData[level];
      const hasData = Object.values(data).some(val => val !== '' && val !== null);
      if (hasData) {
        promises.push(axios.put('/student/education-details', {
          usn,
          educationLevel: level,
          updates: data
        }));
      }
    });

    Promise.all(promises)
      .then(() => {
        toast({ title: 'All details saved', status: 'success' });
        // Navigate to Profile Details
        navigate('/student-profile-details', { state: { usn } }); 
      })
      .catch(err => {
        toast({ title: 'Error saving', description: err.message, status: 'error' });
      })
      .finally(() => setSaving(false));
  };

  const renderForm = (level) => {
    const data = educationData[level];
    const locked = lockedFields[level];
    const isRequired = level === '10TH';

    return (
      <Stack spacing={4}>
        <SimpleGrid columns={{ base: 1, md: 2 }} spacing={6}>
          <FormControl isRequired={isRequired && !locked.institute_name}>
            <FormLabel>Institute Name</FormLabel>
            <Input
              value={data.institute_name || ''}
              onChange={(e) => handleChange(level, 'institute_name', e.target.value)}
              isReadOnly={locked.institute_name}
              variant={locked.institute_name ? 'filled' : 'outline'}
              bg={locked.institute_name ? 'gray.100' : 'white'}
            />
          </FormControl>

          {level !== 'DIPLOMA' && (
            <FormControl>
              <FormLabel>Board</FormLabel>
              <Input
                value={data.board || ''}
                onChange={(e) => handleChange(level, 'board', e.target.value)}
                isReadOnly={locked.board}
                variant={locked.board ? 'filled' : 'outline'}
                bg={locked.board ? 'gray.100' : 'white'}
                placeholder="Enter Board"
              />
            </FormControl>
          )}

          <FormControl>
            <FormLabel>City</FormLabel>
            <Input
              value={data.city || ''}
              onChange={(e) => handleChange(level, 'city', e.target.value)}
              isReadOnly={locked.city}
              variant={locked.city ? 'filled' : 'outline'}
              bg={locked.city ? 'gray.100' : 'white'}
            />
          </FormControl>

          <FormControl isRequired={isRequired && !locked.year_of_passing}>
            <FormLabel>Year of Passing</FormLabel>
            <NumberInput 
               min={1990} 
               max={2030} 
               value={data.year_of_passing || ''}
               onChange={(val) => handleChange(level, 'year_of_passing', val)}
               isReadOnly={locked.year_of_passing}
               variant={locked.year_of_passing ? 'filled' : 'outline'}
            >
              <NumberInputField bg={locked.year_of_passing ? 'gray.100' : 'white'} />
              <NumberInputStepper>
                <NumberIncrementStepper />
                <NumberDecrementStepper />
              </NumberInputStepper>
            </NumberInput>
          </FormControl>

          <FormControl isRequired={isRequired && !locked.result_type}>
            <FormLabel>Result Type</FormLabel>
            <Select
              placeholder="Select Type"
              value={data.result_type || ''}
              onChange={(e) => handleChange(level, 'result_type', e.target.value)}
              isDisabled={locked.result_type}
              bg={locked.result_type ? 'gray.100' : 'white'}
            >
              <option value="PERCENTAGE">Percentage</option>
              <option value="CGPA">CGPA</option>
            </Select>
          </FormControl>

          <FormControl isRequired={isRequired && !locked.result}>
            <FormLabel>Result (Score)</FormLabel>
            <NumberInput 
               min={0}
               max={data.result_type === 'CGPA' ? 10 : 100}
               precision={2} 
               step={0.1}
               value={data.result || ''}
               onChange={(val) => handleChange(level, 'result', val)}
               isReadOnly={locked.result}
               variant={locked.result ? 'filled' : 'outline'}
            >
              <NumberInputField bg={locked.result ? 'gray.100' : 'white'} />
              <NumberInputStepper>
                <NumberIncrementStepper />
                <NumberDecrementStepper />
              </NumberInputStepper>
            </NumberInput>
            <Text fontSize="xs" color="gray.500">
              {data.result_type === 'CGPA' ? 'Max 10 CGPA' : 'Max 100%'}
            </Text>
          </FormControl>
        </SimpleGrid>

        <Button
          mt={4}
          colorScheme="blue"
          onClick={() => handleSingleSave(level)}
          isLoading={saving}
          alignSelf="flex-start"
        >
          Save {level} Details
        </Button>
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
          <Heading fontSize={'3xl'} color="brand.dark">Education History</Heading>
          <Text fontSize={'lg'} color={'gray.600'}>
            Please provide your academic qualifications.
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
              <Tab>Class 10th</Tab>
              <Tab>Class 12th</Tab>
              <Tab>Diploma</Tab>
            </TabList>
            <TabPanels>
              <TabPanel>
                {renderForm('10TH')}
              </TabPanel>
              <TabPanel>
                {renderForm('12TH')}
              </TabPanel>
              <TabPanel>
                {renderForm('DIPLOMA')}
              </TabPanel>
            </TabPanels>
          </Tabs>

          <Stack spacing={10} pt={6}>
            <Flex gap={4}>
              <Button
                flex={1}
                variant="outline"
                size="lg"
                onClick={() => navigate('/student-parent-details')}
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

export default StudentEducationDetails;
