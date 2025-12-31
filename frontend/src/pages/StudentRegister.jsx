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
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
} from '@chakra-ui/react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const StudentRegister = () => {
  const [usn, setUsn] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [verified, setVerified] = useState(false);
  const [timer, setTimer] = useState(0);
  const [canResend, setCanResend] = useState(false);
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    let interval;
    if (timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    } else {
      setCanResend(true);
    }
    return () => clearInterval(interval);
  }, [timer]);

  const handleCheck = (e) => {
    e.preventDefault();
    if (!usn.trim()) return;
    
    setLoading(true);
    setResult(null);
    setOtpSent(false);
    setVerified(false);
    setOtp('');
    
    axios.post('/auth/check-usn', { usn })
      .then((res) => {
        setResult(res.data);
        if (res.data.exists) {
          toast({
            title: 'Student Found',
            status: 'success',
            duration: 2000,
            isClosable: true,
          });
        } else {
           toast({
            title: 'Student Not Found',
            status: 'warning',
            duration: 2000,
            isClosable: true,
          });
        }
      })
      .catch((err) => {
        const message = err.response?.data?.error || 'Check failed';
        toast({
          title: 'Error',
          description: message,
          status: 'error',
          duration: 3000,
          isClosable: true,
        });
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const handleSendOTP = () => {
    setLoading(true);
    axios.post('/auth/send-otp', { usn: result.student.usn })
      .then((res) => {
        setOtpSent(true);
        toast({
          title: 'OTP Sent',
          description: res.data.message,
          status: 'success',
          duration: 3000,
          isClosable: true,
        });
      })
      .catch((err) => {
        const message = err.response?.data?.error || 'Failed to send OTP';
        toast({
          title: 'Error',
          description: message,
          status: 'error',
          duration: 3000,
          isClosable: true,
        });
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const handleVerifyOTP = () => {
    setLoading(true);
    axios.post('/auth/verify-otp', { usn: result.student.usn, otp })
      .then((res) => {
        setVerified(true);
        toast({
          title: 'Success',
          description: 'OTP Verified. Redirecting to Personal Details...',
          status: 'success',
          duration: 2000,
          isClosable: true,
        });
        setTimeout(() => {
          navigate('/student-personal-details', { state: { usn: result.student.usn } });
        }, 1500);
      })
      .catch((err) => {
        const message = err.response?.data?.error || 'Verification failed';
        toast({
          title: 'Error',
          description: message,
          status: 'error',
          duration: 3000,
          isClosable: true,
        });
      })
      .finally(() => {
        setLoading(false);
      });
  };

  return (
    <Flex
      minH="100vh"
      align={'center'}
      justify={'center'}
      bg={useColorModeValue('gray.50', 'gray.800')}
    >
      <Stack spacing={8} mx={'auto'} maxW={'lg'} py={12} px={6} w="full">
        <Stack align={'center'}>
          <Heading fontSize={'4xl'} color="brand.dark">Student Registration</Heading>
          <Text fontSize={'lg'} color={'gray.600'}>
            Enter your USN to verify your details
          </Text>
        </Stack>
        <Box
          rounded={'lg'}
          bg={useColorModeValue('white', 'gray.700')}
          boxShadow={'lg'}
          p={8}
          borderTop="4px solid"
          borderColor="brand.gold"
        >
          {!verified ? (
            <Stack spacing={4}>
              <Box as="form" onSubmit={handleCheck}>
                <FormControl id="usn">
                  <FormLabel>USN</FormLabel>
                  <Input 
                    type="text" 
                    value={usn}
                    onChange={(e) => setUsn(e.target.value)}
                    focusBorderColor="brand.gold"
                    placeholder="Enter USN (e.g., 1RVU23CSE001)"
                    isDisabled={otpSent}
                  />
                </FormControl>
                {!otpSent && (
                  <Button
                    mt={4}
                    w="full"
                    bg={'brand.dark'}
                    color={'white'}
                    _hover={{
                      bg: 'brand.gold',
                    }}
                    type="submit"
                    isLoading={loading}
                  >
                    Check USN
                  </Button>
                )}
              </Box>

              {result && result.exists && !otpSent && (
                <Box>
                  <Alert status="success" borderRadius="md" mb={4}>
                    <AlertIcon />
                    <Box flex="1">
                      <AlertTitle>Student Found!</AlertTitle>
                      <AlertDescription display="block">
                        <Text fontSize="sm">Name: {result.student.full_name}</Text>
                        <Text fontSize="sm">School: {result.student.school_name}</Text>
                      </AlertDescription>
                    </Box>
                  </Alert>
                  <Button
                    w="full"
                    colorScheme="teal"
                    onClick={handleSendOTP}
                    isLoading={loading}
                  >
                    Send OTP to Registered Email
                  </Button>
                </Box>
              )}

              {otpSent && (
                <Box>
                  <FormControl id="otp" mb={4}>
                    <FormLabel>Enter OTP</FormLabel>
                    <Input 
                      type="text" 
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      focusBorderColor="brand.gold"
                      placeholder="Enter 6-digit OTP"
                      maxLength={6}
                    />
                  </FormControl>
                  <Button
                    w="full"
                    colorScheme="green"
                    onClick={handleVerifyOTP}
                    isLoading={loading}
                  >
                    Verify OTP
                  </Button>
                  
                  <Button
                    mt={4}
                    w="full"
                    variant="ghost"
                    size="sm"
                    colorScheme="blue"
                    onClick={handleSendOTP}
                    isDisabled={!canResend || loading}
                  >
                    {timer > 0 ? `Resend OTP in ${timer}s` : 'Resend OTP'}
                  </Button>
                </Box>
              )}
            </Stack>
          ) : (
             <Box textAlign="center" py={10} px={6}>
               <Alert
                 status="success"
                 variant="subtle"
                 flexDirection="column"
                 alignItems="center"
                 justifyContent="center"
                 textAlign="center"
                 height="200px"
                 borderRadius="xl"
               >
                 <AlertIcon boxSize="40px" mr={0} />
                 <AlertTitle mt={4} mb={1} fontSize="lg">
                   Identity Verified!
                 </AlertTitle>
                 <AlertDescription maxWidth="sm">
                   Your USN has been verified via OTP. 
                   <br/>
                   (Data collection steps will follow here...)
                 </AlertDescription>
               </Alert>
             </Box>
          )}

          {result && !result.exists && (
             <Box mt={4}>
                <Alert status="warning" borderRadius="md">
                  <AlertIcon />
                  <AlertTitle>USN Not Found</AlertTitle>
                  <AlertDescription display="block">
                    The USN <strong>{usn}</strong> does not exist in our personal details database. Please contact the administrator.
                  </AlertDescription>
                </Alert>
             </Box>
          )}
        </Box>
      </Stack>
    </Flex>
  );
};

export default StudentRegister;
