import React, { useEffect, useState } from 'react';
import { Box, Container, Heading, Text, Flex, Tag } from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';

const Dashboard = () => {
  const navigate = useNavigate();
  const [user] = useState(() => {
    try {
      const raw = localStorage.getItem('currentUser');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (!user) navigate('/login');
  }, [navigate, user]);

  if (!user) {
    return null;
  }

  return (
    <Box py={12} bg="gray.50">
      <Container maxW="container.xl">
        <Flex align="center" justify="space-between" mb={8}>
          <Heading size="lg" color="brand.dark">
            Welcome, {user.full_name || user.rvu_email}
          </Heading>
          <Tag size="lg" bg="brand.gold" color="white">
            {user.role_name || 'User'}
          </Tag>
        </Flex>
        <Text color="gray.600">
          This is your dashboard. More modules will appear here as we build the portal.
        </Text>
      </Container>
    </Box>
  );
};

export default Dashboard;
