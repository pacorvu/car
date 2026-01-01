import React, { useState, useEffect } from 'react';
import { Box, Flex, Button, Heading, Spacer, IconButton } from '@chakra-ui/react';
import { ArrowBackIcon } from '@chakra-ui/icons';
import { Link as RouterLink, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);

  const updateUser = () => {
    try {
      const raw = localStorage.getItem('currentUser');
      setUser(raw ? JSON.parse(raw) : null);
    } catch {
      setUser(null);
    }
  };

  useEffect(() => {
    setTimeout(updateUser, 0);
    window.addEventListener('auth-change', updateUser);
    return () => window.removeEventListener('auth-change', updateUser);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('currentUser');
    window.dispatchEvent(new Event('auth-change'));
    navigate('/login');
  };

  return (
    <motion.div
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.8, ease: "easeOut" }}
      style={{ position: 'sticky', top: 0, zIndex: 1000 }}
    >
      <Box 
        bg="brand.dark" 
        px={4} 
        py={3} 
        shadow="md"
      >
        <Flex alignItems="center" maxW="container.xl" mx="auto">
        {location.pathname !== '/' && (
          <IconButton
            icon={<ArrowBackIcon />}
            onClick={() => navigate(-1)}
            variant="ghost"
            color="white"
            mr={4}
            aria-label="Go Back"
            _hover={{ bg: 'whiteAlpha.200', color: 'brand.gold' }}
          />
        )}
        <RouterLink to="/">
          <Heading size="md" color="brand.gold">
            Placement Cell
          </Heading>
        </RouterLink>
        <Spacer />
        <Flex gap={4}>
          {!user && (
            <>
              <Button 
                as={RouterLink} 
                to="/" 
                variant="ghost" 
                color="white" 
                _hover={{ bg: 'whiteAlpha.200', color: 'brand.gold' }}
              >
                Home
              </Button>
              {!location.pathname.includes('/student-') && (
                <Button 
                  as={RouterLink} 
                  to="/student-register" 
                  variant="ghost" 
                  color="white" 
                  _hover={{ bg: 'whiteAlpha.200', color: 'brand.gold' }}
                >
                  Student Register
                </Button>
              )}
            </>
          )}
          {user ? (
            <>
              {user.role_name === 'sudo_admin' && (
                <>
                  <Button 
                    as={RouterLink} 
                    to="/admin/stats" 
                    variant="ghost" 
                    color="white"
                    _hover={{ bg: 'whiteAlpha.200', color: 'brand.gold' }}
                  >
                    Overview
                  </Button>
                  <Button 
                    as={RouterLink} 
                    to="/admin/all-students" 
                    variant="ghost" 
                    color="white"
                    _hover={{ bg: 'whiteAlpha.200', color: 'brand.gold' }}
                  >
                    View All Students
                  </Button>
                  <Button 
                    as={RouterLink} 
                    to="/admin/users" 
                    variant="ghost" 
                    color="white"
                    _hover={{ bg: 'whiteAlpha.200', color: 'brand.gold' }}
                  >
                    User Management
                  </Button>
                </>
              )}
              <Button 
                onClick={handleLogout} 
                bg="brand.gold" 
                color="white"
                _hover={{ bg: 'brand.600' }}
              >
                Logout
              </Button>
            </>
          ) : (
            <Button 
              as={RouterLink} 
              to="/login" 
              bg="brand.gold" 
              color="white"
              _hover={{ bg: 'brand.600' }}
            >
              Login
            </Button>
          )}
        </Flex>
      </Flex>
      </Box>
    </motion.div>
  );
};

export default Navbar;
