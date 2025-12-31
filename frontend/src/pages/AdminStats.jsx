import React, { useEffect, useMemo, useState } from 'react';
import { Box, Container, Heading, SimpleGrid, Text, Flex, Icon, HStack, Card, CardBody } from '@chakra-ui/react';
import { FiUsers } from 'react-icons/fi';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const AdminStats = () => {
  const navigate = useNavigate();
  const user = useMemo(() => {
    try {
      const raw = localStorage.getItem('currentUser');
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }, []);
  
  const [stats, setStats] = useState({ totalStudents: 0, schoolStats: [] });
  const [selectedSchool, setSelectedSchool] = useState(null);

  useEffect(() => {
    if (!user || user.role_name !== 'sudo_admin') {
      navigate('/login');
      return;
    }
    axios.get('/admin/stats', { headers: { 'x-user-email': user.rvu_email } })
      .then(res => setStats(res.data))
      .catch(err => console.error(err));
  }, [navigate, user]);

  const maxCount = Math.max(...(stats.schoolStats.map(s => s.count) || [0]));
  
  const selectedSchoolData = selectedSchool ? stats.schoolStats.find(s => s.id === selectedSchool) : null;

  return (
    <Box bg="#f7f7fa" minH="100vh" pb={10}>
      <Container maxW="7xl" px={{ base: 4, sm: 6, lg: 10 }} pt={{ base: 4, sm: 6, lg: 10 }}>
        {/* Total Students Card */}
        <Box
          bgGradient="linear(to-r, #172e36, #1e3a47)"
          p={6}
          borderRadius="xl"
          boxShadow="2xl"
          color="white"
          mb={8}
        >
          <Flex justify="space-between" align="center">
            <Text fontSize="lg" fontWeight="medium" textTransform="uppercase" letterSpacing="widest" opacity={0.8}>
              Total Students
            </Text>
            <Icon as={FiUsers} w={24} h={24} color="brand.gold" opacity={0.9} />
          </Flex>
          <Text fontSize="5xl" fontWeight="extrabold" mt={1}>
            {stats.totalStudents}
          </Text>
        </Box>

        {/* Student Distribution by School */}
        <Box mb={8}>
          <HStack justify="space-between" align="center" mb={4}>
            <Heading as="h2" fontSize="xl" fontWeight="bold" color="gray.700">
              Total Students @RVU school-wise
            </Heading>
          </HStack>
          <Text fontSize="sm" color="gray.500" mb={3}>
            Click on a school to view its programs.
          </Text>
          
          <SimpleGrid columns={{ base: 2, sm: 4, lg: 8 }} spacing={4}>
            {stats.schoolStats.map((school) => {
              const isTopSchool = school.count === maxCount && maxCount > 0;
              const isSelected = selectedSchool === school.id;
              
              return (
                <Box
                  key={school.id}
                  as="button"
                  onClick={() => setSelectedSchool(isSelected ? null : school.id)}
                  bg={isSelected ? '#172e36' : 'white'}
                  p={3}
                  borderRadius="xl"
                  boxShadow={isSelected ? 'xl' : 'md'}
                  textAlign="center"
                  borderBottom="2px solid"
                  borderBottomColor={isSelected ? 'brand.gold' : (isTopSchool ? 'green.500' : 'blue.400')}
                  _hover={{
                    transform: 'scale(1.05)',
                    boxShadow: 'xl',
                  }}
                  transition="all 0.2s"
                  cursor="pointer"
                >
                  <Text fontSize="sm" fontWeight="semibold" color={isSelected ? 'white' : 'gray.700'} noOfLines={2}>
                    {school.name}
                  </Text>
                  <Text
                    fontSize="xl"
                    fontWeight="bold"
                    color={isSelected ? 'brand.gold' : (isTopSchool ? 'green.600' : 'blue.600')}
                  >
                    {school.count}
                  </Text>
                </Box>
              );
            })}
          </SimpleGrid>
        </Box>

        {/* Programs Section */}
        {selectedSchoolData && (
          <Box>
            <Heading size="md" mb={4} color="brand.dark">
              Programs in {selectedSchoolData.name}
            </Heading>
            <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={4}>
              {selectedSchoolData.programs.length > 0 ? (
                selectedSchoolData.programs.map(prog => (
                  <Card 
                    key={prog.id} 
                    cursor="pointer"
                    onClick={() => navigate(`/admin/programs/${prog.id}/students`)}
                    _hover={{ shadow: 'lg', borderColor: 'brand.gold' }}
                    borderLeft="4px solid"
                    borderColor="brand.gold"
                  >
                    <CardBody>
                      <Heading size="sm" color="brand.dark" mb={2}>{prog.name}</Heading>
                      <Text color="gray.600" fontWeight="bold">{prog.count} Students</Text>
                    </CardBody>
                  </Card>
                ))
              ) : (
                <Text color="gray.500">No programs found for this school.</Text>
              )}
            </SimpleGrid>
          </Box>
        )}

      </Container>
    </Box>
  );
};

export default AdminStats;
