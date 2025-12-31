import React, { useState } from 'react';
import {
  Box,
  Flex,
  Heading,
  Text,
  FormControl,
  FormLabel,
  Input,
  InputGroup,
  InputRightElement,
  Button,
  Stack,
  useColorModeValue,
  Checkbox,
  Link,
  useToast,
} from '@chakra-ui/react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { ViewIcon, ViewOffIcon } from '@chakra-ui/icons';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const toast = useToast();
  const navigate = useNavigate();

  const handleLogin = (e) => {
    e.preventDefault();
    axios.post('/auth/login', { email, password })
      .then((res) => {
        const user = res.data.user;
        localStorage.setItem('currentUser', JSON.stringify(user));
        window.dispatchEvent(new Event('auth-change'));
        toast({
          title: 'Signed in',
          status: 'success',
          duration: 2000,
          isClosable: true,
        });
        navigate('/dashboard');
      })
      .catch((err) => {
        const message = err.response?.data?.error || 'Login failed';
        toast({
          title: 'Error',
          description: message,
          status: 'error',
          duration: 3000,
          isClosable: true,
        });
      });
  };

  return (
    <Flex
      minH="100vh"
      align={'center'}
      justify={'center'}
      bg={useColorModeValue('gray.50', 'gray.800')}
    >
      <Stack spacing={8} mx={'auto'} maxW={'lg'} py={12} px={6}>
        <Stack align={'center'}>
          <Heading fontSize={'4xl'} color="brand.dark">Sign in to your account</Heading>
          <Text fontSize={'lg'} color={'gray.600'}>
            to access the placement portal ✌️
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
          <Stack spacing={4} as="form" onSubmit={handleLogin}>
            <FormControl id="email">
              <FormLabel>Email address</FormLabel>
              <Input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                focusBorderColor="brand.gold"
              />
            </FormControl>
            <FormControl id="password">
              <FormLabel>Password</FormLabel>
              <InputGroup>
                <Input 
                  type={showPassword ? 'text' : 'password'} 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  focusBorderColor="brand.gold"
                />
                <InputRightElement h={'full'}>
                  <Button 
                    variant={'ghost'} 
                    onClick={() => setShowPassword((s) => !s)} 
                    color="brand.dark"
                  >
                    {showPassword ? <ViewOffIcon /> : <ViewIcon />}
                  </Button>
                </InputRightElement>
              </InputGroup>
            </FormControl>
            <Stack spacing={10}>
              <Stack
                direction={{ base: 'column', sm: 'row' }}
                align={'start'}
                justify={'space-between'}
              >
                <Checkbox colorScheme="brand">Remember me</Checkbox>
                <Link color={'brand.gold'}>Forgot password?</Link>
              </Stack>
              <Button
                type="submit"
                bg={'brand.dark'}
                color={'white'}
                _hover={{
                  bg: 'brand.900',
                }}
              >
                Sign in
              </Button>
            </Stack>
          </Stack>
        </Box>
      </Stack>
    </Flex>
  );
};

export default LoginPage;
