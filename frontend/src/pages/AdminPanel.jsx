import React, { useEffect, useMemo, useState } from 'react';
import { Box, Container, Heading, Text, SimpleGrid, Card, CardHeader, CardBody, Button, Input, Select, Stack, Flex } from '@chakra-ui/react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const AdminPanel = () => {
  const navigate = useNavigate();
  const user = useMemo(() => {
    try {
      const raw = localStorage.getItem('currentUser');
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }, []);
  const [data, setData] = useState({ universities: [] });
  const [form, setForm] = useState({
    uni_name: '',
    uni_logo: '',
    uni_logo_file: null,
    school_name: '',
    school_abbr: '',
    school_uni: '',
    program_name: '',
    program_level: 'UG',
    program_school: ''
  });
  const [edit, setEdit] = useState({
    uni_id: null, uni_name: '', uni_logo: '',
    school_id: null, school_name: '', school_abbr: '',
    program_id: null, program_name: '', program_level: 'UG'
  });

  useEffect(() => {
    if (!user || user.role_name !== 'sudo_admin') {
      navigate('/login');
      return;
    }
    axios.get('/admin/hierarchy', { headers: { 'x-user-email': user.rvu_email } })
      .then(res => setData(res.data))
  }, [navigate, user]);

  const refresh = () => {
    axios.get('/admin/hierarchy', { headers: { 'x-user-email': user.rvu_email } })
      .then(res => setData(res.data));
  };

  const createUniversity = () => {
    axios.post('/admin/universities', { name: form.uni_name, logo: form.uni_logo }, { headers: { 'x-user-email': user.rvu_email } })
      .then(refresh);
  };
  const uploadUniLogo = () => {
    if (!form.uni_logo_file) return;
    const fd = new FormData();
    fd.append('file', form.uni_logo_file);
    fd.append('bucket', 'logos');
    axios.post('/storage/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then(res => {
        const url = res.data?.url;
        if (url) setForm(f => ({ ...f, uni_logo: url }));
      });
  };
  const createSchool = () => {
    axios.post('/admin/schools', { university_id: Number(form.school_uni), name: form.school_name, abbreviation: form.school_abbr }, { headers: { 'x-user-email': user.rvu_email } })
      .then(refresh);
  };
  const createProgram = () => {
    axios.post('/admin/programs', { school_id: Number(form.program_school), name: form.program_name, graduation_level: form.program_level }, { headers: { 'x-user-email': user.rvu_email } })
      .then(refresh);
  };

  const deleteUniversity = (id) => axios.delete(`/admin/universities/${id}`, { headers: { 'x-user-email': user.rvu_email } }).then(refresh);
  const deleteSchool = (id) => axios.delete(`/admin/schools/${id}`, { headers: { 'x-user-email': user.rvu_email } }).then(refresh);
  const deleteProgram = (id) => axios.delete(`/admin/programs/${id}`, { headers: { 'x-user-email': user.rvu_email } }).then(refresh);
  const updateUniversity = () => axios.put(`/admin/universities/${edit.uni_id}`, { name: edit.uni_name, logo: edit.uni_logo }, { headers: { 'x-user-email': user.rvu_email } }).then(() => { setEdit(e => ({ ...e, uni_id: null })); refresh(); });
  const updateSchool = () => axios.put(`/admin/schools/${edit.school_id}`, { name: edit.school_name, abbreviation: edit.school_abbr }, { headers: { 'x-user-email': user.rvu_email } }).then(() => { setEdit(e => ({ ...e, school_id: null })); refresh(); });
  const updateProgram = () => axios.put(`/admin/programs/${edit.program_id}`, { name: edit.program_name, graduation_level: edit.program_level }, { headers: { 'x-user-email': user.rvu_email } }).then(() => { setEdit(e => ({ ...e, program_id: null })); refresh(); });

  if (!user || user.role_name !== 'sudo_admin') return null;

  return (
    <Box py={10} bg="gray.50">
      <Container maxW="container.xl">
        <Heading mb={4} color="brand.dark">Sudo Admin Panel</Heading>
        <Text mb={8} color="gray.600">Manage universities, schools, and programs.</Text>

        <SimpleGrid columns={{ base: 1, md: 3 }} spacing={6} mb={12}>
          <Card>
            <CardHeader><Heading size="sm">Add University</Heading></CardHeader>
            <CardBody>
              <Stack>
                <Input placeholder="University name" value={form.uni_name} onChange={e => setForm(f => ({ ...f, uni_name: e.target.value }))} />
                <Input placeholder="Logo URL (optional)" value={form.uni_logo} onChange={e => setForm(f => ({ ...f, uni_logo: e.target.value }))} />
                <Flex gap={2} align="center">
                  <Input type="file" onChange={e => setForm(f => ({ ...f, uni_logo_file: e.target.files?.[0] || null }))} />
                  <Button bg="brand.gold" color="white" onClick={uploadUniLogo}>Upload</Button>
                </Flex>
                <Button bg="brand.gold" color="white" onClick={createUniversity}>Add</Button>
              </Stack>
            </CardBody>
          </Card>
          <Card>
            <CardHeader><Heading size="sm">Add School</Heading></CardHeader>
            <CardBody>
              <Stack>
                <Select placeholder="Select university" value={form.school_uni} onChange={e => setForm(f => ({ ...f, school_uni: e.target.value }))}>
                  {data.universities.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                </Select>
                <Input placeholder="School name" value={form.school_name} onChange={e => setForm(f => ({ ...f, school_name: e.target.value }))} />
                <Input placeholder="Abbreviation" value={form.school_abbr} onChange={e => setForm(f => ({ ...f, school_abbr: e.target.value }))} />
                <Button bg="brand.gold" color="white" onClick={createSchool}>Add</Button>
              </Stack>
            </CardBody>
          </Card>
          <Card>
            <CardHeader><Heading size="sm">Add Program</Heading></CardHeader>
            <CardBody>
              <Stack>
                <Select placeholder="Select school" value={form.program_school} onChange={e => setForm(f => ({ ...f, program_school: e.target.value }))}>
                  {data.universities.flatMap(u => u.schools).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
                <Input placeholder="Program name" value={form.program_name} onChange={e => setForm(f => ({ ...f, program_name: e.target.value }))} />
                <Select value={form.program_level} onChange={e => setForm(f => ({ ...f, program_level: e.target.value }))}>
                  <option value="UG">UG</option>
                  <option value="PG">PG</option>
                </Select>
                <Button bg="brand.gold" color="white" onClick={createProgram}>Add</Button>
              </Stack>
            </CardBody>
          </Card>
        </SimpleGrid>

        <Heading size="md" mb={4} color="brand.dark">Hierarchy</Heading>
        <Stack spacing={6}>
            {data.universities.map(u => (
              <Box key={u.id} bg="white" p={4} rounded="md" shadow="sm">
                <Flex justify="space-between" align="center" mb={2}>
                  {edit.uni_id === u.id ? (
                    <Flex gap={2} align="center" w="full">
                      <Input placeholder="Name" value={edit.uni_name} onChange={e => setEdit(v => ({ ...v, uni_name: e.target.value }))} />
                      <Input placeholder="Logo URL" value={edit.uni_logo} onChange={e => setEdit(v => ({ ...v, uni_logo: e.target.value }))} />
                      <Button size="sm" bg="brand.gold" color="white" onClick={updateUniversity}>Save</Button>
                      <Button size="sm" onClick={() => setEdit(e => ({ ...e, uni_id: null }))}>Cancel</Button>
                    </Flex>
                  ) : (
                    <>
                      <Heading size="sm">{u.name}</Heading>
                      <Flex gap={2}>
                        <Button size="sm" onClick={() => setEdit({ ...edit, uni_id: u.id, uni_name: u.name, uni_logo: u.logo || '' })}>Edit</Button>
                        <Button size="sm" colorScheme="red" onClick={() => deleteUniversity(u.id)}>Delete</Button>
                      </Flex>
                    </>
                  )}
                </Flex>
                <Stack pl={4}>
                  {u.schools.map(s => (
                    <Box key={s.id} p={3} bg="gray.50" rounded="md">
                      <Flex justify="space-between" align="center" mb={2}>
                        {edit.school_id === s.id ? (
                          <Flex gap={2} align="center" w="full">
                            <Input placeholder="School name" value={edit.school_name} onChange={e => setEdit(v => ({ ...v, school_name: e.target.value }))} />
                            <Input placeholder="Abbreviation" value={edit.school_abbr} onChange={e => setEdit(v => ({ ...v, school_abbr: e.target.value }))} />
                            <Button size="sm" bg="brand.gold" color="white" onClick={updateSchool}>Save</Button>
                            <Button size="sm" onClick={() => setEdit(e => ({ ...e, school_id: null }))}>Cancel</Button>
                          </Flex>
                        ) : (
                          <>
                            <Text fontWeight="bold">{s.name} ({s.abbreviation})</Text>
                            <Flex gap={2}>
                              <Button size="sm" onClick={() => setEdit({ ...edit, school_id: s.id, school_name: s.name, school_abbr: s.abbreviation })}>Edit</Button>
                              <Button size="sm" colorScheme="red" onClick={() => deleteSchool(s.id)}>Delete</Button>
                            </Flex>
                          </>
                        )}
                      </Flex>
                      <Stack pl={4}>
                        {s.programs.map(p => (
                          <Flex key={p.id} justify="space-between" align="center">
                            {edit.program_id === p.id ? (
                              <Flex gap={2} align="center" w="full">
                                <Input placeholder="Program name" value={edit.program_name} onChange={e => setEdit(v => ({ ...v, program_name: e.target.value }))} />
                                <Select value={edit.program_level} onChange={e => setEdit(v => ({ ...v, program_level: e.target.value }))}>
                                  <option value="UG">UG</option>
                                  <option value="PG">PG</option>
                                </Select>
                                <Button size="sm" bg="brand.gold" color="white" onClick={updateProgram}>Save</Button>
                                <Button size="sm" onClick={() => setEdit(e => ({ ...e, program_id: null }))}>Cancel</Button>
                              </Flex>
                            ) : (
                              <>
                                <Text>- {p.name} ({p.graduation_level})</Text>
                                <Flex gap={2}>
                                  <Button size="xs" onClick={() => setEdit({ ...edit, program_id: p.id, program_name: p.name, program_level: p.graduation_level })}>Edit</Button>
                                  <Button size="xs" colorScheme="red" onClick={() => deleteProgram(p.id)}>Delete</Button>
                                </Flex>
                              </>
                            )}
                          </Flex>
                        ))}
                      </Stack>
                    </Box>
                  ))}
                </Stack>
              </Box>
            ))}
        </Stack>
      </Container>
    </Box>
  );
};

export default AdminPanel;
