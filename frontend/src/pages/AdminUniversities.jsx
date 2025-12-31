import React, { useEffect, useMemo, useState } from 'react';
import { Box, Container, Heading, SimpleGrid, Card, CardBody, Image, Text, Button, Modal, ModalOverlay, ModalContent, ModalHeader, ModalBody, ModalFooter, Input, Flex, IconButton, Tooltip, Tag } from '@chakra-ui/react';
import { EditIcon, AddIcon } from '@chakra-ui/icons';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const AdminUniversities = () => {
  const navigate = useNavigate();
  const user = useMemo(() => {
    try {
      const raw = localStorage.getItem('currentUser');
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }, []);
  const [data, setData] = useState({ universities: [] });
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', logo: '' });
  const [logoFile, setLogoFile] = useState(null);
  const [adding, setAdding] = useState(false);
  const [addForm, setAddForm] = useState({ name: '', logo: '' });
  const [addLogoFile, setAddLogoFile] = useState(null);

  useEffect(() => {
    if (!user || user.role_name !== 'sudo_admin') {
      navigate('/login');
      return;
    }
    axios.get('/admin/hierarchy', { headers: { 'x-user-email': user.rvu_email } })
      .then(res => setData(res.data));
  }, [navigate, user]);

  const handleOpen = (u) => {
    navigate(`/admin/universities/${u.id}/schools`);
  };

  const openEdit = (u, e) => {
    if (e) e.stopPropagation();
    setEditing(u);
    setEditForm({ name: u.name || '', logo: u.logo || '' });
  };

  const saveEdit = () => {
    if (!editing) return;
    axios.put(`/admin/universities/${editing.id}`, { name: editForm.name, logo: editForm.logo }, { headers: { 'x-user-email': user.rvu_email } })
      .then(() => axios.get('/admin/hierarchy', { headers: { 'x-user-email': user.rvu_email } }))
      .then(res => {
        setData(res.data);
        setEditing(null);
      });
  };
  const uploadLogo = () => {
    if (!logoFile) return;
    const fd = new FormData();
    fd.append('file', logoFile);
    fd.append('bucket', 'logos');
    axios.post('/storage/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then(res => {
        const url = res.data?.url;
        if (url) setEditForm(f => ({ ...f, logo: url }));
      });
  };

  return (
    <Box py={12} bg="gray.50">
      <Container maxW="container.xl">
        <Flex align="center" justify="space-between" mb={8}>
          <Heading color="brand.dark">Universities</Heading>
          <Button leftIcon={<AddIcon />} bg="brand.gold" color="white" onClick={() => setAdding(true)}>Add</Button>
        </Flex>
        <SimpleGrid columns={{ base: 1, sm: 2, md: 3, lg: 4 }} spacing={6}>
          {data.universities.map(u => (
            <Card
              key={u.id}
              onClick={() => handleOpen(u)}
              cursor="pointer"
              transition="all 0.2s"
              _hover={{ transform: 'translateY(-4px)', shadow: 'lg' }}
              borderTop="4px solid"
              borderColor="brand.gold"
              bg="white"
              position="relative"
              rounded="lg"
              shadow="sm"
              role="group"
            >
              <IconButton
                aria-label="Edit university"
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
                onClick={(e) => openEdit(u, e)}
              />
              <CardBody>
                <Box
                  h="110px"
                  mb={4}
                  rounded="md"
                  bgGradient="linear(to-r, brand.dark, #223c44)"
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                  overflow="hidden"
                >
                  {u.logo ? (
                    <Image src={u.logo} alt={u.name} objectFit="contain" h="100%" maxH="90px" />
                  ) : (
                    <Text fontSize="2xl" color="white">{u.name[0]}</Text>
                  )}
                </Box>
                <Flex align="center" justify="space-between">
                  <Heading size="sm" color="brand.dark">{u.name}</Heading>
                  <Tag bg="brand.gold" color="white" size="sm">
                    {(u.schools || []).length} schools
                  </Tag>
                </Flex>
              </CardBody>
            </Card>
          ))}
        </SimpleGrid>
        <Modal isOpen={adding} onClose={() => setAdding(false)} isCentered>
          <ModalOverlay />
          <ModalContent>
            <ModalHeader>Add University</ModalHeader>
            <ModalBody>
              <Flex direction="column" gap={3}>
                <Input placeholder="Name" value={addForm.name} onChange={e => setAddForm(f => ({ ...f, name: e.target.value }))} />
                <Input placeholder="Logo URL" value={addForm.logo} onChange={e => setAddForm(f => ({ ...f, logo: e.target.value }))} />
                <Flex gap={2} align="center">
                  <Input type="file" onChange={e => setAddLogoFile(e.target.files?.[0] || null)} />
                  <Button bg="brand.gold" color="white" onClick={() => {
                    if (!addLogoFile) return;
                    const fd = new FormData();
                    fd.append('file', addLogoFile);
                    fd.append('bucket', 'logos');
                    axios.post('/storage/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
                      .then(res => {
                        const url = res.data?.url;
                        if (url) setAddForm(f => ({ ...f, logo: url }));
                      });
                  }}>Upload</Button>
                </Flex>
              </Flex>
            </ModalBody>
            <ModalFooter>
              <Button mr={3} onClick={() => setAdding(false)}>Cancel</Button>
              <Button bg="brand.gold" color="white" onClick={() => {
                axios.post('/admin/universities', { name: addForm.name, logo: addForm.logo }, { headers: { 'x-user-email': user.rvu_email } })
                  .then(() => axios.get('/admin/hierarchy', { headers: { 'x-user-email': user.rvu_email } }))
                  .then(res => {
                    setData(res.data);
                    setAdding(false);
                    setAddForm({ name: '', logo: '' });
                    setAddLogoFile(null);
                  });
              }}>Save</Button>
            </ModalFooter>
          </ModalContent>
        </Modal>
        <Modal isOpen={!!editing} onClose={() => setEditing(null)} isCentered>
          <ModalOverlay />
          <ModalContent>
            <ModalHeader>Edit University</ModalHeader>
            <ModalBody>
              <Flex direction="column" gap={3}>
                <Input placeholder="Name" value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
                <Input placeholder="Logo URL" value={editForm.logo} onChange={e => setEditForm(f => ({ ...f, logo: e.target.value }))} />
                <Flex gap={2} align="center">
                  <Input type="file" onChange={e => setLogoFile(e.target.files?.[0] || null)} />
                  <Button bg="brand.gold" color="white" onClick={uploadLogo}>Upload</Button>
                </Flex>
              </Flex>
            </ModalBody>
            <ModalFooter>
              <Button mr={3} onClick={() => setEditing(null)}>Cancel</Button>
              <Button bg="brand.gold" color="white" onClick={saveEdit}>Save</Button>
            </ModalFooter>
          </ModalContent>
        </Modal>
      </Container>
    </Box>
  );
};

export default AdminUniversities;
