import React, { useEffect, useMemo, useState } from 'react';
import { Box, Container, Heading, SimpleGrid, Card, CardBody, Text, Breadcrumb, BreadcrumbItem, BreadcrumbLink, IconButton, Button, Modal, ModalOverlay, ModalContent, ModalHeader, ModalBody, ModalFooter, Input, Flex } from '@chakra-ui/react';
import { EditIcon, AddIcon } from '@chakra-ui/icons';
import axios from 'axios';
import { useNavigate, useParams, Link as RouterLink } from 'react-router-dom';

const AdminSchools = () => {
  const navigate = useNavigate();
  const { universityId } = useParams();
  const user = useMemo(() => {
    try {
      const raw = localStorage.getItem('currentUser');
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }, []);
  const [uni, setUni] = useState(null);
  const [schools, setSchools] = useState([]);
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', abbreviation: '' });
  const [adding, setAdding] = useState(false);
  const [addForm, setAddForm] = useState({ name: '', abbreviation: '' });

  useEffect(() => {
    if (!user || user.role_name !== 'sudo_admin') {
      navigate('/login');
      return;
    }
    axios.get('/admin/hierarchy', { headers: { 'x-user-email': user.rvu_email } })
      .then(res => {
        const u = res.data.universities.find(x => String(x.id) === String(universityId));
        setUni(u || null);
        setSchools(u ? u.schools || [] : []);
      });
  }, [navigate, user, universityId]);

  const openSchool = (s) => {
    navigate(`/admin/schools/${s.id}/programs`);
  };
  const openEdit = (s, e) => {
    if (e) e.stopPropagation();
    setEditing(s);
    setEditForm({ name: s.name || '', abbreviation: s.abbreviation || '' });
  };
  const saveEdit = () => {
    if (!editing) return;
    axios.put(`/admin/schools/${editing.id}`, { name: editForm.name, abbreviation: editForm.abbreviation }, { headers: { 'x-user-email': user.rvu_email } })
      .then(() => axios.get('/admin/hierarchy', { headers: { 'x-user-email': user.rvu_email } }))
      .then(res => {
        const u = res.data.universities.find(x => String(x.id) === String(universityId));
        setUni(u || null);
        setSchools(u ? u.schools || [] : []);
        setEditing(null);
      });
  };
  const saveAdd = () => {
    axios.post('/admin/schools', { university_id: uni.id, name: addForm.name, abbreviation: addForm.abbreviation }, { headers: { 'x-user-email': user.rvu_email } })
      .then(() => axios.get('/admin/hierarchy', { headers: { 'x-user-email': user.rvu_email } }))
      .then(res => {
        const u = res.data.universities.find(x => String(x.id) === String(universityId));
        setUni(u || null);
        setSchools(u ? u.schools || [] : []);
        setAdding(false);
        setAddForm({ name: '', abbreviation: '' });
      });
  };

  if (!uni) return null;

  return (
    <Box py={12} bg="gray.50">
      <Container maxW="container.xl">
        <Breadcrumb mb={4}>
          <BreadcrumbItem>
            <BreadcrumbLink as={RouterLink} to="/admin/universities">Universities</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbItem isCurrentPage>
            <BreadcrumbLink>{uni.name}</BreadcrumbLink>
          </BreadcrumbItem>
        </Breadcrumb>
        <Flex align="center" justify="space-between" mb={8}>
          <Heading color="brand.dark">{uni.name} Schools</Heading>
          <Button leftIcon={<AddIcon />} bg="brand.gold" color="white" onClick={() => setAdding(true)}>Add</Button>
        </Flex>
        <SimpleGrid columns={{ base: 1, sm: 2, md: 3, lg: 4 }} spacing={6}>
          {schools.map(s => (
            <Card
              key={s.id}
              onClick={() => openSchool(s)}
              cursor="pointer"
              transition="all 0.2s"
              _hover={{ transform: 'translateY(-4px)', shadow: 'lg' }}
              borderTop="4px solid"
              borderColor="brand.gold"
              bg="white"
              role="group"
              >
              <IconButton
                aria-label="Edit school"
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
                onClick={(e) => openEdit(s, e)}
              />
              <CardBody>
                <Heading size="sm" color="brand.dark">{s.name}</Heading>
                <Text color="gray.500" mt={2}>{s.abbreviation}</Text>
                <Text color="gray.500" mt={2}>{(s.programs || []).length} programs</Text>
              </CardBody>
            </Card>
          ))}
        </SimpleGrid>
        <Modal isOpen={!!editing} onClose={() => setEditing(null)} isCentered>
          <ModalOverlay />
          <ModalContent>
            <ModalHeader>Edit School</ModalHeader>
            <ModalBody>
              <Flex direction="column" gap={3}>
                <Input placeholder="Name" value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
                <Input placeholder="Abbreviation" value={editForm.abbreviation} onChange={e => setEditForm(f => ({ ...f, abbreviation: e.target.value }))} />
              </Flex>
            </ModalBody>
            <ModalFooter>
              <Button mr={3} onClick={() => setEditing(null)}>Cancel</Button>
              <Button bg="brand.gold" color="white" onClick={saveEdit}>Save</Button>
            </ModalFooter>
          </ModalContent>
        </Modal>
        <Modal isOpen={adding} onClose={() => setAdding(false)} isCentered>
          <ModalOverlay />
          <ModalContent>
            <ModalHeader>Add School</ModalHeader>
            <ModalBody>
              <Flex direction="column" gap={3}>
                <Input placeholder="Name" value={addForm.name} onChange={e => setAddForm(f => ({ ...f, name: e.target.value }))} />
                <Input placeholder="Abbreviation" value={addForm.abbreviation} onChange={e => setAddForm(f => ({ ...f, abbreviation: e.target.value }))} />
              </Flex>
            </ModalBody>
            <ModalFooter>
              <Button mr={3} onClick={() => setAdding(false)}>Cancel</Button>
              <Button bg="brand.gold" color="white" onClick={saveAdd}>Save</Button>
            </ModalFooter>
          </ModalContent>
        </Modal>
      </Container>
    </Box>
  );
};

export default AdminSchools;
