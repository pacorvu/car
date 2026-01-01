import React, { useState, useEffect } from 'react';
import {
  Box, Flex, VStack, Text, Button, Heading, Table, Thead, Tbody, Tr, Th, Td,
  Badge, Spinner, useToast, Modal, ModalOverlay, ModalContent, ModalHeader,
  ModalBody, ModalCloseButton, ModalFooter, FormControl, FormLabel, Input,
  useDisclosure, IconButton, Tooltip, Select, Checkbox, HStack, Textarea
} from '@chakra-ui/react';
import { FaUserPlus, FaUsers, FaSync, FaUserShield, FaArrowRight, FaArrowLeft, FaExternalLinkAlt, FaListAlt } from 'react-icons/fa';
import axios from 'axios';
// import { useNavigate } from 'react-router-dom';
import ViewAllStudentsComponent from '../components/ViewAllStudentsComponent';

const AdminLoginManagement = () => {
  // const navigate = useNavigate();
  const [roles, setRoles] = useState([]);
  const [selectedRole, setSelectedRole] = useState(null);
  const [users, setUsers] = useState([]);
  const [isLoadingRoles, setIsLoadingRoles] = useState(true);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  
  // View All Students Mode State
  const [isViewAllStudentsMode, setIsViewAllStudentsMode] = useState(false);
  
  // Create User Modal State
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserUsn, setNewUserUsn] = useState('');
  const [newUserPersonalEmail, setNewUserPersonalEmail] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const toast = useToast();

  useEffect(() => {
    fetchRoles();
  }, []);

  useEffect(() => {
    if (selectedRole) {
      fetchUsers(selectedRole.id);
    }
  }, [selectedRole]);

  const getAuthHeaders = () => {
    const user = JSON.parse(localStorage.getItem('currentUser') || '{}');
    return {
      headers: {
        'x-user-email': user.rvu_email || ''
      }
    };
  };



  const fetchRoles = async () => {
    setIsLoadingRoles(true);
    try {
      const response = await axios.get('/admin/roles', getAuthHeaders());
      setRoles(response.data.roles);
      if (response.data.roles.length > 0) {
        // Default select 'student' if available, otherwise first role
        const studentRole = response.data.roles.find(r => r.name.toLowerCase() === 'student');
        setSelectedRole(studentRole || response.data.roles[0]);
      }
    } catch (error) {
      toast({
        title: 'Error fetching roles',
        description: error.response?.data?.error || error.message,
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setIsLoadingRoles(false);
    }
  };

  const fetchUsers = async (roleId) => {
    setIsLoadingUsers(true);
    try {
      const response = await axios.get(`/admin/roles/${roleId}/users`, getAuthHeaders());
      setUsers(response.data.users);
    } catch (error) {
      toast({
        title: 'Error fetching users',
        description: error.response?.data?.error || error.message,
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setIsLoadingUsers(false);
    }
  };



  const handleCreateUser = async () => {
    if (!newUserEmail || !newUserPassword) {
      toast({
        title: 'Missing fields',
        description: 'Please provide both email and password',
        status: 'warning',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    if (selectedRole?.name?.toLowerCase() === 'student' && !newUserUsn) {
      toast({
        title: 'Missing USN',
        description: 'USN is required for student users',
        status: 'warning',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    setIsCreating(true);
    try {
      await axios.post('/admin/logins/create', {
        email: newUserEmail,
        password: newUserPassword,
        roleId: selectedRole.id,
        usn: newUserUsn || null,
        personal_email: newUserPersonalEmail || null
      });
      
      toast({
        title: 'User created successfully',
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
      
      onClose();
      setNewUserEmail('');
      setNewUserPassword('');
      setNewUserUsn('');
      setNewUserPersonalEmail('');
      fetchUsers(selectedRole.id);
    } catch (error) {
      toast({
        title: 'Error creating user',
        description: error.response?.data?.error || error.message,
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setIsCreating(false);
    }
  };



  return (
    <Flex h="calc(100vh - 64px)" overflow="hidden">
      {/* Sidebar */}
      <Box 
        w="250px" 
        bg="gray.900" 
        color="white" 
        p={4} 
        borderRight="1px" 
        borderColor="gray.700"
        overflowY="auto"
      >
        <Heading size="md" mb={6} color="brand.gold" display="flex" alignItems="center" gap={2}>
          <FaUserShield /> Roles
        </Heading>
        
        {isLoadingRoles ? (
          <Flex justify="center" py={4}><Spinner color="brand.gold" /></Flex>
        ) : (
          <VStack spacing={2} align="stretch">
            {roles.map(role => (
              <Button
                key={role.id}
                variant={selectedRole?.id === role.id ? 'solid' : 'ghost'}
                colorScheme={selectedRole?.id === role.id ? 'yellow' : 'gray'}
                justifyContent="flex-start"
                onClick={() => setSelectedRole(role)}
                _hover={{ bg: selectedRole?.id === role.id ? 'brand.gold' : 'gray.700' }}
                bg={selectedRole?.id === role.id ? 'brand.gold' : 'transparent'}
                color={selectedRole?.id === role.id ? 'gray.900' : 'gray.300'}
              >
                {role.name.charAt(0).toUpperCase() + role.name.slice(1)}
              </Button>
            ))}
          </VStack>
        )}
      </Box>

      {/* Main Content */}
      <Box flex="1" bg="gray.800" p={8} overflowY="auto">
        {isViewAllStudentsMode ? (
          <Box>
            <Flex justify="space-between" align="center" mb={6}>
              <Button 
                leftIcon={<FaArrowLeft />} 
                onClick={() => setIsViewAllStudentsMode(false)}
                variant="ghost"
                color="white"
                _hover={{ bg: 'whiteAlpha.200' }}
              >
                Back to User Management
              </Button>
            </Flex>
            <Box bg="white" borderRadius="lg" overflow="hidden">
              <ViewAllStudentsComponent isEmbedded={true} />
            </Box>
          </Box>
        ) : (
          <>
            <Flex justify="space-between" align="center" mb={6}>
              <Heading size="lg" color="white">
                {selectedRole ? `${selectedRole.name.charAt(0).toUpperCase() + selectedRole.name.slice(1)} Users` : 'Users'}
              </Heading>
              
              <Flex gap={3}>

                {selectedRole?.name?.toLowerCase() === 'student' && (
                   <Button
                     leftIcon={<FaListAlt />}
                     colorScheme="teal"
                     variant="outline"
                     onClick={() => setIsViewAllStudentsMode(true)}
                     _hover={{ bg: 'teal.900' }}
                   >
                     View All Students
                   </Button>
                )}
                
                <Button
                  leftIcon={<FaUserPlus />}
                  colorScheme="brand"
                  bg="brand.gold"
                  color="white"
                  _hover={{ bg: 'brand.600' }}
                  onClick={onOpen}
                  isDisabled={!selectedRole}
                >
                  Add User
                </Button>
                
                <IconButton
                  icon={<FaSync />}
                  aria-label="Refresh"
                  onClick={() => selectedRole && fetchUsers(selectedRole.id)}
                  isLoading={isLoadingUsers}
                />
              </Flex>
            </Flex>

            <Box bg="gray.900" borderRadius="lg" overflow="hidden" boxShadow="xl">
              {isLoadingUsers ? (
                <Flex justify="center" align="center" h="200px">
                  <Spinner size="xl" color="brand.gold" />
                </Flex>
              ) : users.length === 0 ? (
                <Flex justify="center" align="center" h="200px" color="gray.400">
                  <Text>No users found for this role.</Text>
                </Flex>
              ) : (
                <Table variant="simple" colorScheme="whiteAlpha">
                  <Thead bg="gray.700">
                    <Tr>
                      <Th color="gray.300">Email</Th>
                      {selectedRole?.name?.toLowerCase() === 'student' && (
                        <Th color="gray.300">USN</Th>
                      )}
                      <Th color="gray.300">Created At</Th>
                      <Th color="gray.300">Role</Th>
                    </Tr>
                  </Thead>
                  <Tbody>
                    {users.map(user => (
                      <Tr key={user.id} _hover={{ bg: 'whiteAlpha.50' }}>
                        <Td color="white">{user.rvu_email}</Td>
                        {selectedRole?.name?.toLowerCase() === 'student' && (
                          <Td color="gray.300">{user.usn || '-'}</Td>
                        )}
                        <Td color="gray.400">
                          {new Date(user.created_at).toLocaleDateString()}
                        </Td>
                        <Td>
                          <Badge colorScheme={selectedRole?.name === 'sudo_admin' ? 'purple' : 'blue'}>
                            {selectedRole?.name}
                          </Badge>
                        </Td>
                      </Tr>
                    ))}
                  </Tbody>
                </Table>
              )}
            </Box>
          </>
        )}
      </Box>

      {/* Create User Modal */}
      <Modal isOpen={isOpen} onClose={onClose}>
        <ModalOverlay />
        <ModalContent bg="gray.800" color="white">
          <ModalHeader>Add New {selectedRole?.name} User</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <VStack spacing={4}>
              {selectedRole?.name?.toLowerCase() === 'student' && (
                <FormControl isRequired>
                  <FormLabel>USN</FormLabel>
                  <Input 
                    placeholder="Enter USN" 
                    value={newUserUsn}
                    onChange={(e) => setNewUserUsn(e.target.value)}
                    bg="gray.700"
                    border="none"
                  />
                </FormControl>
              )}

              <FormControl isRequired>
                <FormLabel>Email Address</FormLabel>
                <Input 
                  placeholder="Enter email" 
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  bg="gray.700"
                  border="none"
                />
              </FormControl>
              
              <FormControl>
                <FormLabel>Personal Email (Optional)</FormLabel>
                <Input 
                  placeholder="Enter personal email" 
                  value={newUserPersonalEmail}
                  onChange={(e) => setNewUserPersonalEmail(e.target.value)}
                  bg="gray.700"
                  border="none"
                />
              </FormControl>

              <FormControl isRequired>
                <FormLabel>Password</FormLabel>
                <Input 
                  type="password" 
                  placeholder="Enter password" 
                  value={newUserPassword}
                  onChange={(e) => setNewUserPassword(e.target.value)}
                  bg="gray.700"
                  border="none"
                />
              </FormControl>
            </VStack>
          </ModalBody>

          <ModalFooter>
            <Button variant="ghost" mr={3} onClick={onClose} color="gray.300">
              Cancel
            </Button>
            <Button 
              colorScheme="brand" 
              bg="brand.gold" 
              color="white" 
              _hover={{ bg: 'brand.600' }}
              onClick={handleCreateUser}
              isLoading={isCreating}
            >
              Create User
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Flex>
  );
};

export default AdminLoginManagement;
