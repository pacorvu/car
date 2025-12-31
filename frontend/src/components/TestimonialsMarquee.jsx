import React from 'react';
import { Box, Heading, Text, Container, Avatar, Flex, VStack, Icon, Button, Center } from '@chakra-ui/react';
import { FaQuoteLeft, FaArrowRight } from 'react-icons/fa';
import SpotlightCard from './SpotlightCard';

const testimonials = [
  {
    name: "Aditi Sharma",
    role: "Software Engineer at Google",
    batch: "B.Tech CSE, 2023",
    content: "The placement support at RV University was exceptional. The mock interviews and coding rounds prepared me well for the actual process. I'm grateful for the guidance.",
    image: "https://bit.ly/dan-abramov"
  },
  {
    name: "Rahul Verma",
    role: "Data Analyst at Microsoft",
    batch: "B.Tech CSE, 2023",
    content: "CAR cell helped me refine my resume and connect with alumni. The networking opportunities were a game changer for my career path.",
    image: "https://bit.ly/ryan-florence"
  },
  {
    name: "Sreya Iyer",
    role: "Product Manager at Atlassian",
    batch: "B.Des, 2024",
    content: "Transitioning from design to product was smooth thanks to the workshops organized by the placement cell. Highly recommended!",
    image: "https://bit.ly/code-beast"
  },
  {
    name: "Vikram Singh",
    role: "Frontend Dev at Amazon",
    batch: "B.Tech CSE, 2023",
    content: "The constant support and mentorship from the faculty and placement coordinators gave me the confidence to crack the interview.",
    image: "https://bit.ly/sage-adebayo"
  },
  {
    name: "Priya Menon",
    role: "UX Designer at Swiggy",
    batch: "B.Des, 2024",
    content: "I landed my dream job thanks to the campus drives. The process was transparent and well-managed.",
    image: "https://bit.ly/prosper-baba"
  }
];

const TestimonialsMarquee = () => {
  return (
    <Box py={20} bg="brand.dark" overflow="hidden" position="relative">
      <Container maxW="container.xl" mb={12}>
        <VStack spacing={4} textAlign="center">
          <Heading color="brand.gold" size="xl">Student Voices</Heading>
          <Text color="gray.300" fontSize="lg" maxW="2xl">
            Hear from our alumni who have successfully started their careers at top organizations around the globe.
          </Text>
        </VStack>
      </Container>
      
      {/* Marquee Container */}
      <Box 
        className="marquee-container" 
        display="flex" 
        width="100%" 
        overflow="hidden"
        mb={12}
        position="relative"
        _before={{
          content: '""',
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: "150px",
          bgGradient: "linear(to-r, brand.dark, transparent)",
          zIndex: 2
        }}
        _after={{
          content: '""',
          position: "absolute",
          right: 0,
          top: 0,
          bottom: 0,
          width: "150px",
          bgGradient: "linear(to-l, brand.dark, transparent)",
          zIndex: 2
        }}
      >
        <Box 
          className="marquee-content" 
          display="flex" 
          gap={8} 
          px={4}
          width="max-content"
          animation="scroll 50s linear infinite"
          _hover={{ animationPlayState: 'paused' }}
          sx={{
            '@keyframes scroll': {
              '0%': { transform: 'translateX(0)' },
              '100%': { transform: 'translateX(-50%)' }
            }
          }}
        >
          {/* Double the list for seamless infinite scroll */}
          {[...testimonials, ...testimonials].map((t, i) => (
            <Box key={i} minW="400px" maxW="400px">
              <SpotlightCard className="h-full bg-gray-800/40 border-gray-700/50 backdrop-blur-sm">
                <Box p={8} h="100%" display="flex" flexDirection="column">
                  <Icon as={FaQuoteLeft} color="brand.gold" w={8} h={8} mb={4} opacity={0.6} />
                  <Text color="gray.200" fontSize="md" lineHeight="tall" fontStyle="italic" mb={6} flex={1}>
                    "{t.content}"
                  </Text>
                  <Flex align="center" mt="auto" pt={6} borderTop="1px solid" borderColor="whiteAlpha.200" w="full">
                    <Avatar src={t.image} name={t.name} size="md" mr={4} border="2px solid" borderColor="brand.gold" />
                    <Box>
                      <Text fontWeight="bold" color="white" fontSize="md">{t.name}</Text>
                      <Text fontSize="sm" color="brand.gold">{t.role}</Text>
                      <Text fontSize="xs" color="gray.500">{t.batch}</Text>
                    </Box>
                  </Flex>
                </Box>
              </SpotlightCard>
            </Box>
          ))}
        </Box>
      </Box>

      <Center>
        <Button 
          rightIcon={<FaArrowRight />} 
          variant="outline" 
          colorScheme="brand" 
          color="brand.gold"
          borderColor="brand.gold"
          _hover={{ bg: 'brand.gold', color: 'brand.dark' }}
          size="lg"
        >
          View More Stories
        </Button>
      </Center>
    </Box>
  );
};

export default TestimonialsMarquee;
