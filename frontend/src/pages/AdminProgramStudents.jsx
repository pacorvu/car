import React, { useEffect, useMemo, useState } from 'react';
import { Box, Container, Heading, SimpleGrid, Card, CardBody, Text, Breadcrumb, BreadcrumbItem, BreadcrumbLink, Avatar, Flex, Tag, Table, Thead, Tbody, Tr, Th, Td, Button, Input } from '@chakra-ui/react';
import axios from 'axios';
import { useNavigate, useParams, Link as RouterLink } from 'react-router-dom';

const AdminProgramStudents = () => {
  const navigate = useNavigate();
  const { programId } = useParams();
  const user = useMemo(() => {
    try {
      const raw = localStorage.getItem('currentUser');
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }, []);
  const [students, setStudents] = useState([]);
  const [meta, setMeta] = useState({ uni: null, school: null, program: null });
  const [uploadFile, setUploadFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);

  useEffect(() => {
    if (!user || user.role_name !== 'sudo_admin') {
      navigate('/login');
      return;
    }
    axios.get(`/admin/programs/${programId}/students`, { headers: { 'x-user-email': user.rvu_email } })
      .then(res => setStudents(res.data.students || []));
    axios.get('/admin/hierarchy', { headers: { 'x-user-email': user.rvu_email } })
      .then(res => {
        let uni = null, school = null, program = null;
        for (const u of res.data.universities) {
          for (const s of u.schools) {
            for (const p of s.programs) {
              if (String(p.id) === String(programId)) {
                uni = u; school = s; program = p;
              }
            }
          }
        }
        setMeta({ uni, school, program });
      });
  }, [navigate, user, programId]);

  return (
    <Box py={12} bg="gray.50">
      <Container maxW="container.xl">
        <Breadcrumb mb={4}>
          <BreadcrumbItem>
            <BreadcrumbLink as={RouterLink} to="/admin/universities">Universities</BreadcrumbLink>
          </BreadcrumbItem>
          {meta.uni && (
            <BreadcrumbItem>
              <BreadcrumbLink as={RouterLink} to={`/admin/universities/${meta.uni.id}/schools`}>{meta.uni.name}</BreadcrumbLink>
            </BreadcrumbItem>
          )}
          {meta.school && (
            <BreadcrumbItem>
              <BreadcrumbLink as={RouterLink} to={`/admin/schools/${meta.school.id}/programs`}>{meta.school.name}</BreadcrumbLink>
            </BreadcrumbItem>
          )}
          <BreadcrumbItem isCurrentPage>
            <BreadcrumbLink>Students</BreadcrumbLink>
          </BreadcrumbItem>
        </Breadcrumb>
        <Flex align="center" justify="space-between" mb={4}>
          <Heading color="brand.dark">{meta.program ? meta.program.name : 'Program'} Students</Heading>
          <Flex gap={2} align="center">
            <Input type="file" accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={e => setUploadFile(e.target.files?.[0] || null)} />
            <Button bg="brand.gold" color="white" isLoading={uploading} onClick={() => {
              if (!uploadFile) return;
              setUploading(true);
              const fd = new FormData();
              fd.append('file', uploadFile);
              axios.post(`/admin/programs/${programId}/students/bulk`, fd, { headers: { 'x-user-email': user.rvu_email } })
                .then(res => {
                  setUploadResult(res.data);
                  return axios.get(`/admin/programs/${programId}/students`, { headers: { 'x-user-email': user.rvu_email } });
                })
                .then(res => setStudents(res.data.students || []))
                .finally(() => setUploading(false));
            }}>Upload</Button>
          </Flex>
        </Flex>
        {uploadResult && (
          <Box bg="white" p={4} rounded="md" shadow="sm" mb={4}>
            <Text color="brand.dark" fontWeight="bold">Upload Summary</Text>
            <Text color="gray.600">Inserted/Updated: {uploadResult.inserted_or_updated}</Text>
            {uploadResult.errors && uploadResult.errors.length > 0 && (
              <>
                <Text color="red.600" mt={2}>Errors:</Text>
                <Table size="sm" mt={2}>
                  <Thead>
                    <Tr>
                      <Th>Row</Th>
                      <Th>Error</Th>
                    </Tr>
                  </Thead>
                  <Tbody>
                    {uploadResult.errors.map((e, i) => (
                      <Tr key={i}>
                        <Td>{e.row}</Td>
                        <Td>{e.error}</Td>
                      </Tr>
                    ))}
                  </Tbody>
                </Table>
              </>
            )}
          </Box>
        )}
        <Box bg="white" p={4} rounded="md" shadow="sm">
          <Table variant="simple">
            <Thead>
              <Tr>
                <Th>USN</Th>
                <Th>Name</Th>
                <Th>Gender</Th>
              </Tr>
            </Thead>
            <Tbody>
              {students.map(st => (
                <Tr key={st.usn}>
                  <Td>{st.usn}</Td>
                  <Td>{st.full_name}</Td>
                  <Td>{st.gender}</Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        </Box>
      </Container>
    </Box>
  );
};

export default AdminProgramStudents;
