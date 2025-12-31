import React, { useEffect, useMemo, useState } from 'react';
import { Box, Container, Heading, SimpleGrid, Card, CardBody, Text, Breadcrumb, BreadcrumbItem, BreadcrumbLink, Tag, Flex, IconButton, Button, Modal, ModalOverlay, ModalContent, ModalHeader, ModalBody, ModalFooter, Input, Select } from '@chakra-ui/react';
import { EditIcon, AddIcon } from '@chakra-ui/icons';
import axios from 'axios';
import { useNavigate, useParams, Link as RouterLink } from 'react-router-dom';

const AdminPrograms = () => {
  const navigate = useNavigate();
  const { schoolId } = useParams();
  const user = useMemo(() => {
    try {
      const raw = localStorage.getItem('currentUser');
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }, []);
  const [school, setSchool] = useState(null);
  const [uni, setUni] = useState(null);
  const [programs, setPrograms] = useState([]);
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', graduation_level: 'UG' });
  const [adding, setAdding] = useState(false);
  const [addForm, setAddForm] = useState({ name: '', graduation_level: 'UG' });

  useEffect(() => {
    if (!user || user.role_name !== 'sudo_admin') {
      navigate('/login');
      return;
    }
    axios.get('/admin/hierarchy', { headers: { 'x-user-email': user.rvu_email } })
      .then(res => {
        let foundSchool = null;
        let foundUni = null;
        for (const u of res.data.universities) {
          for (const s of u.schools) {
            if (String(s.id) === String(schoolId)) {
              foundSchool = s;
              foundUni = u;
              break;
            }
          }
        }
        setSchool(foundSchool);
        setUni(foundUni);
        setPrograms(foundSchool ? (foundSchool.programs || []) : []);
      });
  }, [navigate, user, schoolId]);

  if (!school || !uni) return null;

  return (
    <Box py={12} bg="gray.50">
      <Container maxW="container.xl">
        <Breadcrumb mb={4}>
          <BreadcrumbItem>
            <BreadcrumbLink as={RouterLink} to="/admin/universities">Universities</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbItem>
            <BreadcrumbLink as={RouterLink} to={`/admin/universities/${uni.id}/schools`}>{uni.name}</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbItem isCurrentPage>
            <BreadcrumbLink>{school.name}</BreadcrumbLink>
          </BreadcrumbItem>
        </Breadcrumb>
        <Flex align="center" justify="space-between" mb={8}>
          <Heading color="brand.dark">{school.name} Programs</Heading>
          <Button leftIcon={<AddIcon />} bg="brand.gold" color="white" onClick={() => setAdding(true)}>Add</Button>
        </Flex>
        <SimpleGrid columns={{ base: 1, sm: 2, md: 3, lg: 4 }} spacing={6}>
          {programs.map(p => (
            <Card
              key={p.id}
              onClick={() => navigate(`/admin/programs/${p.id}/students`)}
              transition="all 0.2s"
              _hover={{ transform: 'translateY(-2px)', shadow: 'lg' }}
              borderTop="4px solid"
              borderColor="brand.gold"
              bg="white"
              role="group"
            >
              <IconButton
                aria-label="Edit program"
                icon={<EditIcon />}
                size="md"
                position="absolute"
                right="3"
                top="3"
                zIndex={10}
                opacity={0}
                pointerEvents="none"
                rounded="full"
                boxShadow="md"
                transition="all 0.2s ease"
                color="white"
                bg="brand.gold"
                _groupHover={{ opacity: 1, pointerEvents: 'auto', transform: 'scale(1.05)' }}
                _hover={{ bg: 'brand.gold' }}
                onClick={(e) => { e.stopPropagation(); setEditing(p); setEditForm({ name: p.name || '', graduation_level: p.graduation_level || 'UG' }); }}
              />
              <CardBody>
                <Flex align="center" justify="space-between" mb={2}>
                  <Heading size="sm" color="brand.dark">{p.name}</Heading>
                  <Tag bg="brand.gold" color="white">{p.graduation_level}</Tag>
                </Flex>
                <Text color="gray.500">Program ID: {p.id}</Text>
              </CardBody>
            </Card>
          ))}
        </SimpleGrid>
        <Modal isOpen={!!editing} onClose={() => setEditing(null)} isCentered>
          <ModalOverlay />
          <ModalContent>
            <ModalHeader>Edit Program</ModalHeader>
            <ModalBody>
              <Input placeholder="Name" value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} mb={3} />
              <Select value={editForm.graduation_level} onChange={e => setEditForm(f => ({ ...f, graduation_level: e.target.value }))}>
                <option value="UG">UG</option>
                <option value="PG">PG</option>
              </Select>
            </ModalBody>
            <ModalFooter>
              <Button mr={3} onClick={() => setEditing(null)}>Cancel</Button>
              <Button bg="brand.gold" color="white" onClick={() => {
                axios.put(`/admin/programs/${editing.id}`, { name: editForm.name, graduation_level: editForm.graduation_level }, { headers: { 'x-user-email': user.rvu_email } })
                  .then(() => axios.get('/admin/hierarchy', { headers: { 'x-user-email': user.rvu_email } }))
                  .then(res => {
                    let foundSchool = null;
                    for (const u of res.data.universities) {
                      for (const s of u.schools) {
                        if (String(s.id) === String(schoolId)) {
                          foundSchool = s;
                          break;
                        }
                      }
                    }
                    setPrograms(foundSchool ? (foundSchool.programs || []) : []);
                    setEditing(null);
                  });
              }}>Save</Button>
            </ModalFooter>
          </ModalContent>
        </Modal>
        <Modal isOpen={adding} onClose={() => setAdding(false)} isCentered>
          <ModalOverlay />
          <ModalContent>
            <ModalHeader>Add Program</ModalHeader>
            <ModalBody>
              <Input placeholder="Name" value={addForm.name} onChange={e => setAddForm(f => ({ ...f, name: e.target.value }))} mb={3} />
              <Select value={addForm.graduation_level} onChange={e => setAddForm(f => ({ ...f, graduation_level: e.target.value }))}>
                <option value="UG">UG</option>
                <option value="PG">PG</option>
              </Select>
            </ModalBody>
            <ModalFooter>
              <Button mr={3} onClick={() => setAdding(false)}>Cancel</Button>
              <Button bg="brand.gold" color="white" onClick={() => {
                axios.post('/admin/programs', { school_id: school.id, name: addForm.name, graduation_level: addForm.graduation_level }, { headers: { 'x-user-email': user.rvu_email } })
                  .then(() => axios.get('/admin/hierarchy', { headers: { 'x-user-email': user.rvu_email } }))
                  .then(res => {
                    let foundSchool = null;
                    for (const u of res.data.universities) {
                      for (const s of u.schools) {
                        if (String(s.id) === String(schoolId)) {
                          foundSchool = s;
                          break;
                        }
                      }
                    }
                    setPrograms(foundSchool ? (foundSchool.programs || []) : []);
                    setAdding(false);
                    setAddForm({ name: '', graduation_level: 'UG' });
                  });
              }}>Save</Button>
            </ModalFooter>
          </ModalContent>
        </Modal>
      </Container>
    </Box>
  );
};

export default AdminPrograms;
