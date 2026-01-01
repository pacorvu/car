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

const StudentCommunicationDetails = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  
  // Expect USN from navigation state
  const usn = location.state?.usn;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({});
  const [lockedFields, setLockedFields] = useState({});
  
  // Verification states
  const [emailVerified, setEmailVerified] = useState(false);
  const [otp, setOtp] = useState('');
  const [showOtpInput, setShowOtpInput] = useState(false);

  const bg = useColorModeValue('gray.50', 'gray.800');
  const cardBg = useColorModeValue('white', 'gray.700');

  const fetchDetails = () => {
    setLoading(true);
    axios.post('/student/communication-details', { usn })
      .then((res) => {
        const data = res.data.communication;
        
        if (!data.phone_country_code) {
          data.phone_country_code = '+91';
        }

        setFormData(data);
        
        const locked = {};
        Object.keys(data).forEach(key => {
          if (data[key] !== null && data[key] !== '' && data[key] !== undefined) {
            locked[key] = true;
          }
        });
        
        locked['college_email'] = true;
        delete locked['personal_email'];
        
        if (data.personal_email) {
            setEmailVerified(true);
        }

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
    
    setTimeout(fetchDetails, 0);
  }, [usn, navigate, toast]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    if (name === 'personal_email') {
      setEmailVerified(false);
      setShowOtpInput(false);
      setOtp('');
    }
  };

  const sendEmailOtp = () => {
    if (!formData.personal_email) {
      toast({ title: 'Please enter an email', status: 'warning' });
      return;
    }
    setLoading(true);
    axios.post('/auth/send-email-otp', { email: formData.personal_email })
      .then(() => {
        setShowOtpInput(true);
        toast({ title: 'OTP Sent', description: 'Check your email inbox', status: 'success' });
      })
      .catch(err => {
        toast({ title: 'Error sending OTP', description: err.response?.data?.error, status: 'error' });
      })
      .finally(() => setLoading(false));
  };

  const verifyEmailOtp = () => {
    setLoading(true);
    axios.post('/auth/verify-email-otp', { email: formData.personal_email, otp })
      .then(() => {
        setEmailVerified(true);
        setShowOtpInput(false);
        toast({ title: 'Email Verified', status: 'success' });
      })
      .catch(err => {
        toast({ title: 'Verification failed', description: err.response?.data?.error, status: 'error' });
      })
      .finally(() => setLoading(false));
  };

  const handleSave = () => {
    // Check if email is verified
    if (formData.personal_email && !emailVerified) {
      toast({
        title: 'Email not verified',
        description: 'Please verify your personal email before saving.',
        status: 'warning',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    setSaving(true);
    
    axios.put('/student/communication-details', { usn, updates: formData })
      .then(() => {
        // Check Part Completion
        return axios.post('/student/status', { usn });
      })
      .then((statusRes) => {
        const status = statusRes.data;
        if (status.part2) {
           toast({
            title: 'Part 2 Completed',
            description: 'Moving to Academic Details...',
            status: 'success',
            duration: 2000,
            isClosable: true,
          });
          setTimeout(() => {
            navigate('/student-education-details', { state: { usn } });
          }, 1500);
        } else {
           // Construct error message
           const missing = [];
           if (!status.details.personal) missing.push('Personal Details');
           if (!status.details.parent) missing.push('Parent Details');
           if (!status.details.communication) missing.push('Communication Details');
           
           toast({
            title: 'Part 2 Incomplete',
            description: `Please complete: ${missing.join(', ')}`,
            status: 'warning',
            duration: 5000,
            isClosable: true,
          });
        }
      })
      .catch((err) => {
        toast({
          title: 'Error',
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
  const renderField = (label, name, type = 'text', options = null) => {
    const isLocked = lockedFields[name];
    
    return (
      <FormControl id={name} isRequired={!isLocked}>
        <FormLabel>{label}</FormLabel>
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
          <Heading fontSize={'3xl'} color="brand.dark">Communication Details</Heading>
          <Text fontSize={'lg'} color={'gray.600'}>
            Review contact information and update if necessary.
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
          <Stack spacing={6}>
            <SimpleGrid columns={{ base: 1, md: 2 }} spacing={6}>
              {/* Personal Email with Verify Button */}
              <FormControl id="personal_email" isRequired={!lockedFields['personal_email']}>
                <FormLabel>Personal Email</FormLabel>
                <Flex gap={2}>
                  <Input
                    type="email"
                    name="personal_email"
                    value={formData.personal_email || ''}
                    onChange={handleChange}
                    isReadOnly={lockedFields['personal_email']}
                    variant={lockedFields['personal_email'] ? 'filled' : 'outline'}
                    bg={lockedFields['personal_email'] ? 'gray.100' : 'white'}
                    placeholder="Enter Personal Email"
                    borderColor={emailVerified ? 'green.400' : 'inherit'}
                  />
                  {!emailVerified && !lockedFields['personal_email'] && (
                     <Button 
                       onClick={sendEmailOtp} 
                       isLoading={loading}
                       colorScheme="blue"
                       size="md"
                       px={6}
                     >
                       Verify
                     </Button>
                  )}
                  {emailVerified && (
                    <Button colorScheme="green" variant="solid" isDisabled>Verified</Button>
                  )}
                </Flex>
                {showOtpInput && !emailVerified && (
                  <Flex mt={2} gap={2}>
                    <Input 
                      placeholder="Enter OTP" 
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                    />
                    <Button onClick={verifyEmailOtp} isLoading={loading} colorScheme="green">Submit</Button>
                  </Flex>
                )}
              </FormControl>

              {renderField('College Email', 'college_email', 'email')}
              
              {/* Phone Number Section with Country Code */}
              <FormControl isRequired={!lockedFields['phone_number']}>
                <FormLabel>Phone Number</FormLabel>
                <Flex gap={2}>
                  <Box w="100px">
                    <Input
                      name="phone_country_code"
                      value={formData.phone_country_code || '+91'}
                      onChange={(e) => {
                         // Max 4 chars
                         if (e.target.value.length <= 4) {
                           handleChange(e);
                         }
                      }}
                      isReadOnly={lockedFields['phone_country_code']}
                      variant={lockedFields['phone_country_code'] ? 'filled' : 'outline'}
                      bg={lockedFields['phone_country_code'] ? 'gray.100' : 'white'}
                      placeholder="+91"
                    />
                    <Text fontSize="xs" color="gray.500" mt={1}>Code</Text>
                  </Box>
                  <Box flex={1}>
                    <Input
                      type="tel"
                      name="phone_number"
                      value={formData.phone_number || ''}
                      onChange={handleChange}
                      isReadOnly={lockedFields['phone_number']}
                      variant={lockedFields['phone_number'] ? 'filled' : 'outline'}
                      bg={lockedFields['phone_number'] ? 'gray.100' : 'white'}
                      placeholder="Enter Phone Number"
                    />
                    <Text fontSize="xs" color="gray.500" mt={1}>Number</Text>
                  </Box>
                </Flex>
              </FormControl>

            </SimpleGrid>
            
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
                bg={'brand.dark'}
                color={'white'}
                _hover={{ bg: 'brand.gold' }}
                size="lg"
                onClick={handleSave}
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

export default StudentCommunicationDetails;
