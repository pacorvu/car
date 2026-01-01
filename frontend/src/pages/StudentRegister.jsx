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
import { motion, AnimatePresence } from 'framer-motion';
import RegistrationStepper from '../components/RegistrationStepper';

const MotionBox = motion(Box);
const MotionFlex = motion(Flex);
const MotionButton = motion(Button);

const StudentRegister = () => {
  const [usn, setUsn] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [verified, setVerified] = useState(false);
  const [timer, setTimer] = useState(0);
  const [canResend, setCanResend] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const toast = useToast();
  const navigate = useNavigate();

  const totalSteps = 10;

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
        setTimer(60);
        setCanResend(false);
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

  // Brand Colors
  const brandGold = '#d4aa61';
  const brandDark = '#1f363d';
  
  const bgColor = useColorModeValue('gray.50', 'gray.900');
  const cardBg = useColorModeValue('white', 'gray.800');

  return (
    <Flex
      minH="100vh"
      direction="column"
      bg={bgColor}
      overflow="hidden"
    >
      {/* Full Width Stepper Navbar */}
      <RegistrationStepper currentStep={currentStep} />

      {/* Main Content Area */}
      <Flex 
        flex="1" 
        align="center" 
        justify="center" 
        p={8}
        position="relative"
      >
        <MotionBox
          w="full"
          maxW="6xl"
          bg={cardBg}
          rounded="3xl"
          p={12}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ 
            opacity: 1, 
            scale: 1,
            boxShadow: [
              `0 20px 50px -12px ${brandDark}20`,
              `0 20px 50px -12px ${brandGold}30`,
              `0 20px 50px -12px ${brandDark}20`
            ]
          }}
          transition={{ 
            opacity: { duration: 0.5 },
            scale: { duration: 0.5 },
            boxShadow: { duration: 3, repeat: Infinity, ease: "easeInOut" }
          }}
          borderTop={`6px solid ${brandGold}`}
        >
          <Stack spacing={8} align="center" w="full">
            <Stack align="center" spacing={2}>
              <Heading 
                fontSize="5xl" 
                color={brandDark} 
                fontWeight="800"
                letterSpacing="tight"
              >
                Student Registration
              </Heading>
              <Text fontSize="xl" color="gray.500">
                Begin your journey by verifying your USN
              </Text>
            </Stack>

            <Box w="full" maxW="lg">
              <AnimatePresence mode="wait">
                {!verified ? (
                  <MotionBox
                    key="form"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ duration: 0.4 }}
                  >
                    <Stack spacing={6}>
                      <Box as="form" onSubmit={handleCheck}>
                        <FormControl id="usn">
                          <FormLabel fontWeight="700" color={brandDark} fontSize="lg">University Seat Number (USN)</FormLabel>
                          <Input 
                            type="text" 
                            value={usn}
                            onChange={(e) => setUsn(e.target.value)}
                            focusBorderColor={brandGold}
                            placeholder="e.g., 1RVU23CSE001"
                            isDisabled={otpSent}
                            size="lg"
                            h="16"
                            fontSize="lg"
                            borderWidth="2px"
                            borderColor="gray.200"
                            _hover={{ borderColor: brandGold }}
                            rounded="xl"
                          />
                        </FormControl>
                        {!otpSent && (
                          <MotionButton
                            mt={8}
                            w="full"
                            h="16"
                            fontSize="xl"
                            bg={brandDark}
                            color="white"
                            _hover={{
                              bg: brandGold,
                              transform: 'translateY(-2px)',
                              boxShadow: 'lg',
                            }}
                            type="submit"
                            isLoading={loading}
                            whileTap={{ scale: 0.98 }}
                            rounded="xl"
                            fontWeight="bold"
                          >
                            Verify USN
                          </MotionButton>
                        )}
                      </Box>

                      {result && result.exists && !otpSent && (
                        <MotionBox
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                        >
                          <Alert 
                            status="success" 
                            variant="subtle"
                            flexDirection="column"
                            alignItems="center"
                            justifyContent="center"
                            textAlign="center"
                            height="200px"
                            rounded="2xl"
                            bg="green.50"
                            border="1px solid"
                            borderColor="green.200"
                          >
                            <AlertIcon boxSize="40px" mr={0} color="green.500" />
                            <AlertTitle mt={4} mb={1} fontSize="xl">
                              Student Found!
                            </AlertTitle>
                            <AlertDescription maxWidth="sm">
                              <Text fontWeight="bold" color={brandDark}>{result.student.full_name}</Text>
                              <Text fontSize="sm" color="gray.600">{result.student.school_name}</Text>
                            </AlertDescription>
                          </Alert>
                          <Button
                            mt={6}
                            w="full"
                            h="16"
                            fontSize="lg"
                            bg={brandGold}
                            color="white"
                            onClick={handleSendOTP}
                            isLoading={loading}
                            _hover={{
                              bg: '#c49a50',
                              transform: 'translateY(-2px)',
                              boxShadow: 'lg',
                            }}
                            rounded="xl"
                            fontWeight="bold"
                          >
                            Send OTP to Registered Email
                          </Button>
                        </MotionBox>
                      )}

                      {otpSent && (
                        <MotionBox
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                        >
                          <FormControl id="otp" mb={6}>
                            <FormLabel fontWeight="700" color={brandDark} fontSize="lg">Enter Verification Code</FormLabel>
                            <Input 
                              type="text" 
                              value={otp}
                              onChange={(e) => setOtp(e.target.value)}
                              focusBorderColor={brandGold}
                              placeholder="• • • • • •"
                              maxLength={6}
                              size="lg"
                              h="16"
                              borderWidth="2px"
                              textAlign="center"
                              fontSize="3xl"
                              letterSpacing="0.5em"
                              fontWeight="bold"
                              rounded="xl"
                            />
                          </FormControl>
                          <Button
                            w="full"
                            h="16"
                            fontSize="xl"
                            bg="green.500"
                            color="white"
                            onClick={handleVerifyOTP}
                            isLoading={loading}
                            _hover={{
                              bg: 'green.600',
                              transform: 'translateY(-2px)',
                              boxShadow: 'lg',
                            }}
                            rounded="xl"
                            fontWeight="bold"
                          >
                            Verify & Proceed
                          </Button>
                          
                          <Button
                            mt={4}
                            w="full"
                            variant="ghost"
                            size="lg"
                            color={brandDark}
                            onClick={handleSendOTP}
                            isDisabled={!canResend || loading}
                            _hover={{ bg: 'gray.100', color: brandGold }}
                            rounded="xl"
                          >
                            {timer > 0 ? `Resend OTP in ${timer}s` : 'Resend OTP'}
                          </Button>
                        </MotionBox>
                      )}
                    </Stack>
                  </MotionBox>
                ) : (
                  <MotionBox
                    key="success"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    textAlign="center" 
                    py={10}
                  >
                    <Alert
                      status="success"
                      variant="subtle"
                      flexDirection="column"
                      alignItems="center"
                      justifyContent="center"
                      textAlign="center"
                      minH="300px"
                      rounded="3xl"
                      bg="green.50"
                      border="2px solid"
                      borderColor="green.200"
                    >
                      <MotionBox
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", stiffness: 200, damping: 10 }}
                      >
                        <AlertIcon boxSize="60px" mr={0} color="green.500" />
                      </MotionBox>
                      <AlertTitle mt={6} mb={2} fontSize="3xl" fontWeight="800" color={brandDark}>
                        Verified Successfully!
                      </AlertTitle>
                      <AlertDescription maxWidth="sm" fontSize="lg" color="gray.600">
                        Redirecting you to the next step...
                      </AlertDescription>
                    </Alert>
                  </MotionBox>
                )}
              </AnimatePresence>

              {result && !result.exists && (
                <MotionBox 
                  mt={6}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <Alert 
                    status="error" 
                    rounded="xl"
                    variant="left-accent"
                    borderColor="red.500"
                    bg="red.50"
                  >
                    <AlertIcon color="red.500" />
                    <Box>
                      <AlertTitle fontWeight="bold" color="red.700">USN Not Found</AlertTitle>
                      <AlertDescription display="block" mt={1} color="red.600">
                        The USN <strong>{usn}</strong> does not exist in our database.
                      </AlertDescription>
                    </Box>
                  </Alert>
                </MotionBox>
              )}
            </Box>
          </Stack>
        </MotionBox>
      </Flex>
    </Flex>
  );
};

export default StudentRegister;
