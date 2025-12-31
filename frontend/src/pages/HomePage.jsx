import React from 'react';
import { Box, Container, Heading, Text, SimpleGrid, Stat, StatLabel, StatNumber, StatHelpText, Image, Stack, Button, Flex } from '@chakra-ui/react';
import { FaGraduationCap, FaBriefcase, FaChartLine } from 'react-icons/fa';
import { Link as RouterLink } from 'react-router-dom';
import TestimonialsMarquee from '../components/TestimonialsMarquee';

const HomePage = () => {
  return (
    <Box>
      {/* Hero Section */}
      <Box 
        bg="brand.dark" 
        color="white" 
        py={20} 
        px={4}
        textAlign="center"
      >
        <Container maxW="container.xl">
          <Heading as="h1" size="2xl" mb={6} color="brand.gold">
            Shaping Futures, Creating Opportunities
          </Heading>
          <Text fontSize="xl" mb={8} maxW="2xl" mx="auto" color="gray.300">
            Connecting talented students with world-class organizations. Your journey to a successful career starts here.
          </Text>
          <Button 
            as={RouterLink}
            to="/login"
            size="lg" 
            bg="brand.gold" 
            color="white" 
            _hover={{ bg: 'brand.600' }}
          >
            Get Started
          </Button>
        </Container>
      </Box>

      {/* Statistics Section */}
      <Box py={16} bg="gray.50">
        <Container maxW="container.xl">
          <Heading textAlign="center" mb={12} color="brand.dark">Placement Highlights</Heading>
          <SimpleGrid columns={{ base: 1, md: 3 }} spacing={10}>
            <StatBox 
              icon={FaGraduationCap} 
              label="Students Placed" 
              number="1,200+" 
              helpText="Across various disciplines" 
            />
            <StatBox 
              icon={FaBriefcase} 
              label="Recruiting Partners" 
              number="500+" 
              helpText="Top global companies" 
            />
            <StatBox 
              icon={FaChartLine} 
              label="Highest Package" 
              number="₹45 LPA" 
              helpText="International placement" 
            />
          </SimpleGrid>
        </Container>
      </Box>

      {/* About Section */}
      <Box py={16}>
        <Container maxW="container.xl">
          <SimpleGrid columns={{ base: 1, md: 2 }} spacing={10} alignItems="center">
            <Box>
              <Heading mb={6} color="brand.dark">About Our Cell</Heading>
              <Text fontSize="lg" color="gray.600" mb={4}>
                The Corporate and Alumni Relations (CAR) cell is dedicated to facilitating the career growth of our students. We bridge the gap between academia and industry by organizing recruitment drives, internships, and training sessions.
              </Text>
              <Text fontSize="lg" color="gray.600">
                Our rigorous placement process ensures that students are well-prepared to face interviews and excel in their chosen fields.
              </Text>
            </Box>
            <Box bg="brand.gold" h="300px" rounded="lg" display="flex" alignItems="center" justifyContent="center">
              <Text color="white" fontWeight="bold" fontSize="2xl">[Image Placeholder]</Text>
            </Box>
          </SimpleGrid>
        </Container>
      </Box>

      {/* Testimonials Section */}
      <TestimonialsMarquee />
    </Box>
  );
};

const StatBox = ({ icon, label, number, helpText }) => {
  return (
    <Box 
      p={6} 
      bg="white" 
      shadow="lg" 
      rounded="lg" 
      textAlign="center"
      borderTop="4px solid"
      borderColor="brand.gold"
      transition="transform 0.2s"
      _hover={{ transform: 'translateY(-5px)' }}
    >
      <Box color="brand.dark" fontSize="3xl" mb={4} display="inline-block">
        {React.createElement(icon)}
      </Box>
      <Stat>
        <StatLabel fontSize="lg" color="gray.500">{label}</StatLabel>
        <StatNumber fontSize="4xl" color="brand.dark">{number}</StatNumber>
        <StatHelpText>{helpText}</StatHelpText>
      </Stat>
    </Box>
  );
};

export default HomePage;
