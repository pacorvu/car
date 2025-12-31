import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Container,
  Heading,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Spinner,
  Text,
  Input,
  InputGroup,
  InputLeftElement,
  Button,
  useToast,
  Badge,
  Flex,
  Select,
  HStack,
  IconButton,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  Checkbox,
  Stack,
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverBody,
  PopoverArrow,
  PopoverCloseButton,
  PopoverHeader,
  SimpleGrid
} from '@chakra-ui/react';
import { SearchIcon, DownloadIcon, ChevronLeftIcon, ChevronRightIcon, SettingsIcon } from '@chakra-ui/icons';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';
import MultiSelect from './MultiSelect';

const ViewAllStudentsComponent = ({ isEmbedded = false }) => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);
  
  // Filters
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [selectedSchools, setSelectedSchools] = useState([]);
  const [selectedPrograms, setSelectedPrograms] = useState([]);
  const [selectedYears, setSelectedYears] = useState([]);
  
  // Selection State
  const [selectedUsns, setSelectedUsns] = useState(new Set());
  const [selectAllMatching, setSelectAllMatching] = useState(false);
  
  // Metadata for filters
  const [schools, setSchools] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [years, setYears] = useState([]);

  // Column Visibility
  const [visibleColumns, setVisibleColumns] = useState({
    usn: true,
    full_name: true,
    gender: true,
    school_name: true,
    program_name: true,
    year_of_joining: true,
    email: true,
    phone: true
  });

  const navigate = useNavigate();
  const toast = useToast();

  const user = useMemo(() => {
    try {
      const raw = localStorage.getItem('currentUser');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, []);

  // Initial Data Fetch (Hierarchy)
  useEffect(() => {
    if (!user || user.role_name !== 'sudo_admin') {
      navigate('/login');
      return;
    }
    
    // Fetch Filter Options
    const fetchMetadata = async () => {
      try {
        const res = await axios.get('/admin/hierarchy', {
          headers: { 'x-user-email': user.rvu_email }
        });
        
        const allSchools = res.data.universities.flatMap(u => u.schools);
        setSchools(allSchools);
        
        // Extract all programs
        const allPrograms = allSchools.flatMap(s => s.programs);
        setPrograms(allPrograms);

        // Generate years (e.g., 2021 to current year + 1)
        const currentYear = new Date().getFullYear();
        const yearList = [];
        for (let y = 2021; y <= currentYear + 1; y++) {
          yearList.push(y);
        }
        setYears(yearList);

      } catch (err) {
        console.error("Error fetching metadata", err);
      }
    };
    
    fetchMetadata();
  }, [user, navigate]);

  // Search Debounce (min 3 chars)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput.length >= 3 || searchInput.length === 0) {
        setAppliedSearch(searchInput);
        setPage(1);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Reset selection when filters change
  useEffect(() => {
    setSelectedUsns(new Set());
    setSelectAllMatching(false);
  }, [appliedSearch, selectedSchools, selectedPrograms, selectedYears]);

  // Fetch Students when filters/pagination change
  useEffect(() => {
    if (!user) return;
    fetchStudents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, limit, appliedSearch, selectedSchools, selectedPrograms, selectedYears]);

  const toggleStudentSelection = (usn) => {
    if (selectAllMatching) {
      // If we are in "Select All Matching" mode, unchecking one means we switch to manual selection
      // This is complex because we don't have all IDs.
      // For simplicity, if user unchecks one in "Select All Matching" mode, we just disable the mode and clear selection
      // Or we can say "Selection cleared"
      toast({
        title: 'Selection cleared',
        description: 'You deselected an item while in "Select All Matching" mode.',
        status: 'info',
        duration: 2000,
      });
      setSelectAllMatching(false);
      setSelectedUsns(new Set());
    } else {
      const newSelected = new Set(selectedUsns);
      if (newSelected.has(usn)) {
        newSelected.delete(usn);
      } else {
        newSelected.add(usn);
      }
      setSelectedUsns(newSelected);
    }
  };

  const handleSelectPage = (e) => {
    const isChecked = e.target.checked;
    if (isChecked) {
      const newSelected = new Set(selectedUsns);
      students.forEach(s => newSelected.add(s.usn));
      setSelectedUsns(newSelected);
    } else {
      // If unchecking page header, we deselect the current page's students
      // If selectAllMatching was on, it turns off
      if (selectAllMatching) {
        setSelectAllMatching(false);
        setSelectedUsns(new Set());
      } else {
        const newSelected = new Set(selectedUsns);
        students.forEach(s => newSelected.delete(s.usn));
        setSelectedUsns(newSelected);
      }
    }
  };

  const handleSelectAllMatching = () => {
    setSelectAllMatching(true);
    // When selecting all matching, we visually select everything
    // We don't necessarily need to fetch all IDs right now unless we want to perform an action immediately
    // But for UI consistency, we'll keep the flag true.
  };

  const isPageSelected = students.length > 0 && students.every(s => selectedUsns.has(s.usn) || selectAllMatching);
  const isPagePartiallySelected = students.some(s => selectedUsns.has(s.usn)) && !isPageSelected;

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/admin/students', {
        headers: { 'x-user-email': user.rvu_email },
        params: {
          page,
          limit,
          search: appliedSearch,
          school: selectedSchools.join(','),
          program: selectedPrograms.join(','),
          year: selectedYears.join(',')
        }
      });
      setStudents(res.data.students || []);
      setTotal(res.data.total || 0);
    } catch (err) {
      console.error(err);
      toast({
        title: 'Error fetching students',
        description: err.response?.data?.error || err.message,
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (exportAll = false) => {
    try {
      let dataToExport = [];
      
      if (exportAll) {
        toast({
          title: 'Preparing full export...',
          status: 'info',
          duration: 2000,
        });
        const res = await axios.get('/admin/students', {
          headers: { 'x-user-email': user.rvu_email },
          params: {
            export: 'true',
            search: appliedSearch,
            school: selectedSchools.join(','),
            program: selectedPrograms.join(','),
            year: selectedYears.join(',')
          }
        });
        dataToExport = res.data.students || [];
      } else {
        dataToExport = students;
      }

      if (dataToExport.length === 0) {
        toast({ title: 'No data to export', status: 'warning' });
        return;
      }

      // Filter columns based on visibility
      const processedData = dataToExport.map(s => {
        const row = {};
        if (visibleColumns.usn) row['USN'] = s.usn;
        if (visibleColumns.full_name) row['Name'] = s.full_name;
        if (visibleColumns.gender) row['Gender'] = s.gender;
        if (visibleColumns.school_name) row['School'] = s.school_name;
        if (visibleColumns.program_name) row['Program'] = s.program_name;
        if (visibleColumns.year_of_joining) row['Year'] = s.year_of_joining;
        if (visibleColumns.email) row['Email'] = s.email;
        if (visibleColumns.phone) row['Phone'] = s.phone;
        return row;
      });

      const ws = XLSX.utils.json_to_sheet(processedData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Students");
      XLSX.writeFile(wb, exportAll ? "All_Students_Full_Export.xlsx" : "Students_Page_Export.xlsx");
      
      toast({ title: 'Export successful', status: 'success' });
    } catch (err) {
      console.error(err);
      toast({ title: 'Export failed', description: err.message, status: 'error' });
    }
  };

  const totalPages = Math.ceil(total / limit);

  // Helper to toggle column
  const toggleColumn = (key) => {
    setVisibleColumns(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const columnLabels = {
    usn: 'USN',
    full_name: 'Name',
    gender: 'Gender',
    school_name: 'School',
    program_name: 'Program',
    year_of_joining: 'Year',
    email: 'Email',
    phone: 'Phone'
  };

  const Wrapper = isEmbedded ? Box : Container;
  const wrapperProps = isEmbedded ? { bg: 'white', p: 4, borderRadius: 'md' } : { maxW: "container.xl" };

  return (
    <Box bg={isEmbedded ? "transparent" : "#f7f7fa"} minH={isEmbedded ? "auto" : "100vh"} py={isEmbedded ? 0 : 8}>
      <Wrapper {...wrapperProps}>
        
        {/* Header Area */}
        <Flex justify="space-between" align="center" mb={6} flexWrap="wrap" gap={4}>
          {!isEmbedded && <Heading size="lg" color="brand.dark">All Students View</Heading>}
          
          <HStack spacing={4} ml={isEmbedded ? "auto" : 0} w={isEmbedded ? "100%" : "auto"} justifyContent={isEmbedded ? "flex-end" : "flex-start"}>
            {/* Column Visibility Toggle */}
            <Popover placement="bottom-end">
              <PopoverTrigger>
                <Button leftIcon={<SettingsIcon />} variant="outline" colorScheme="blue" size="sm">
                  Columns
                </Button>
              </PopoverTrigger>
              <PopoverContent w="200px">
                <PopoverArrow />
                <PopoverCloseButton />
                <PopoverHeader fontWeight="bold">Show/Hide Columns</PopoverHeader>
                <PopoverBody>
                  <Stack spacing={2}>
                    {Object.keys(visibleColumns).map(key => (
                      <Checkbox 
                        key={key} 
                        isChecked={visibleColumns[key]} 
                        onChange={() => toggleColumn(key)}
                      >
                        {columnLabels[key]}
                      </Checkbox>
                    ))}
                  </Stack>
                </PopoverBody>
              </PopoverContent>
            </Popover>

            {/* Export Menu */}
            <Menu>
              <MenuButton as={Button} leftIcon={<DownloadIcon />} colorScheme="green" size="sm">
                Export
              </MenuButton>
              <MenuList>
                <MenuItem onClick={() => handleExport(false)}>Export Current Page</MenuItem>
                <MenuItem onClick={() => handleExport(true)} fontWeight="bold">Export All Data</MenuItem>
              </MenuList>
            </Menu>
          </HStack>
        </Flex>

        {/* Filters Area */}
        <Box bg="white" p={6} borderRadius="xl" shadow={isEmbedded ? "none" : "sm"} mb={6} border={isEmbedded ? "none" : "1px solid"} borderColor="gray.100">
          <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} spacing={4} mb={4}>
            {/* Search */}
            <InputGroup>
              <InputLeftElement pointerEvents="none">
                <SearchIcon color="gray.300" />
              </InputLeftElement>
              <Input 
                placeholder="Search USN or Name..." 
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                bg="gray.50"
              />
            </InputGroup>

            {/* School Filter */}
            <MultiSelect 
              label="Schools"
              options={schools.map(s => ({ label: s.name, value: s.name }))}
              selectedValues={selectedSchools}
              onChange={(vals) => { setSelectedSchools(vals); setPage(1); }}
            />

            {/* Program Filter */}
            <MultiSelect 
              label="Programs"
              options={programs
                .filter(p => selectedSchools.length === 0 || selectedSchools.includes(p.school_name))
                .map(p => ({ label: p.name, value: String(p.id) }))}
              selectedValues={selectedPrograms}
              onChange={(vals) => { setSelectedPrograms(vals); setPage(1); }}
            />

            {/* Year Filter */}
            <MultiSelect 
              label="Years"
              options={years.map(y => ({ label: String(y), value: String(y) }))}
              selectedValues={selectedYears}
              onChange={(vals) => { setSelectedYears(vals); setPage(1); }}
            />
          </SimpleGrid>
        </Box>

        {/* Selection Banner */}
        {isPageSelected && !selectAllMatching && total > students.length && (
          <Box bg="blue.50" p={2} mb={4} borderRadius="md" textAlign="center" border="1px solid" borderColor="blue.200">
             <Text fontSize="sm" color="blue.800">
               All <b>{students.length}</b> students on this page are selected. 
               <Button variant="link" colorScheme="blue" ml={2} onClick={handleSelectAllMatching}>
                 Select all <b>{total}</b> students matching this filter
               </Button>
             </Text>
          </Box>
        )}
        {selectAllMatching && (
          <Box bg="green.50" p={2} mb={4} borderRadius="md" textAlign="center" border="1px solid" borderColor="green.200">
             <Text fontSize="sm" color="green.800">
               All <b>{total}</b> students matching the current filter are selected.
               <Button variant="link" colorScheme="red" ml={2} onClick={() => { setSelectAllMatching(false); setSelectedUsns(new Set()); }}>
                 Clear selection
               </Button>
             </Text>
          </Box>
        )}

        {/* Data Table */}
        <Box bg="white" borderRadius="xl" shadow={isEmbedded ? "none" : "md"} overflowX="auto" border={isEmbedded ? "none" : "1px solid"} borderColor="gray.200">
          {loading ? (
            <Flex justify="center" align="center" py={20}>
              <Spinner size="xl" color="brand.gold" thickness="4px" />
            </Flex>
          ) : (
            <Table variant="simple" size="sm">
              <Thead bg="gray.50">
                <Tr>
                  <Th w="40px">
                    <Checkbox 
                      isChecked={isPageSelected}
                      isIndeterminate={isPagePartiallySelected}
                      onChange={handleSelectPage}
                      colorScheme="brand"
                    />
                  </Th>
                  {visibleColumns.usn && <Th>USN</Th>}
                  {visibleColumns.full_name && <Th>Name</Th>}
                  {visibleColumns.school_name && <Th>School</Th>}
                  {visibleColumns.program_name && <Th>Program</Th>}
                  {visibleColumns.year_of_joining && <Th>Year</Th>}
                  {visibleColumns.email && <Th>Contact</Th>}
                </Tr>
              </Thead>
              <Tbody>
                {students.length > 0 ? (
                  students.map((student) => (
                    <Tr 
                      key={student.usn} 
                      _hover={{ bg: 'blue.50', cursor: 'pointer' }} 
                      transition="all 0.2s"
                      // onClick={() => navigate(`/admin/student/${student.usn}`)} // Conflict with checkbox?
                    >
                      <Td w="40px">
                        <Checkbox 
                          isChecked={selectAllMatching || selectedUsns.has(student.usn)}
                          onChange={(e) => {
                            e.stopPropagation();
                            toggleStudentSelection(student.usn);
                          }}
                          colorScheme="brand"
                        />
                      </Td>
                      {visibleColumns.usn && <Td fontWeight="bold" color="brand.dark" onClick={() => navigate(`/admin/student/${student.usn}`)} cursor="pointer">{student.usn}</Td>}
                      {visibleColumns.full_name && (
                        <Td onClick={() => navigate(`/admin/student/${student.usn}`)} cursor="pointer">
                          <Flex align="center" gap={2}>
                            <Text fontWeight="medium">{student.full_name}</Text>
                            {visibleColumns.gender && (
                              <Badge 
                                size="sm" 
                                colorScheme={student.gender === 'Male' ? 'blue' : student.gender === 'Female' ? 'pink' : 'gray'}
                                borderRadius="full"
                                px={2}
                              >
                                {student.gender ? student.gender[0] : '?'}
                              </Badge>
                            )}
                          </Flex>
                        </Td>
                      )}
                      {visibleColumns.school_name && <Td fontSize="sm" onClick={() => navigate(`/admin/student/${student.usn}`)} cursor="pointer">{student.school_name}</Td>}
                      {visibleColumns.program_name && <Td fontSize="sm" maxW="200px" isTruncated title={student.program_name} onClick={() => navigate(`/admin/student/${student.usn}`)} cursor="pointer">{student.program_name}</Td>}
                      {visibleColumns.year_of_joining && <Td onClick={() => navigate(`/admin/student/${student.usn}`)} cursor="pointer">{student.year_of_joining}</Td>}
                      {visibleColumns.email && (
                        <Td onClick={() => navigate(`/admin/student/${student.usn}`)} cursor="pointer">
                          <Stack spacing={0}>
                            <Text fontSize="sm" fontWeight="medium">{student.email}</Text>
                            {visibleColumns.phone && <Text fontSize="xs" color="gray.500">{student.phone}</Text>}
                          </Stack>
                        </Td>
                      )}
                    </Tr>
                  ))
                ) : (
                  <Tr>
                    <Td colSpan={Object.values(visibleColumns).filter(Boolean).length} textAlign="center" py={12}>
                      <Flex direction="column" align="center" justify="center" color="gray.400">
                        <SearchIcon w={8} h={8} mb={2} />
                        <Text fontSize="lg">No students found matching your filters.</Text>
                      </Flex>
                    </Td>
                  </Tr>
                )}
              </Tbody>
            </Table>
          )}
        </Box>

        {/* Pagination Controls */}
        <Flex 
          mt={6} 
          justify="space-between" 
          align="center" 
          flexDir={{ base: 'column', sm: 'row' }}
          gap={4}
          bg="white"
          p={4}
          borderRadius="lg"
          shadow={isEmbedded ? "none" : "sm"}
        >
          <HStack spacing={4}>
            <Text fontSize="sm" color="gray.600">Rows per page:</Text>
            <Select 
              w="80px" 
              size="sm" 
              value={limit} 
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
              borderRadius="md"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </Select>
            <Text fontSize="sm" color="gray.600" fontWeight="medium">
              {(page - 1) * limit + 1} - {Math.min(page * limit, total)} of {total} records
            </Text>
          </HStack>

          <HStack spacing={2}>
            <IconButton
              icon={<ChevronLeftIcon w={6} h={6} />}
              onClick={() => setPage(p => Math.max(1, p - 1))}
              isDisabled={page === 1 || loading}
              aria-label="Previous Page"
              variant="outline"
              colorScheme="brand"
              size="sm"
            />
            <Flex 
              w="32px" 
              h="32px" 
              align="center" 
              justify="center" 
              bg="brand.gold" 
              color="white" 
              borderRadius="full" 
              fontWeight="bold"
              fontSize="sm"
            >
              {page}
            </Flex>
            <IconButton
              icon={<ChevronRightIcon w={6} h={6} />}
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              isDisabled={page >= totalPages || loading}
              aria-label="Next Page"
              variant="outline"
              colorScheme="brand"
              size="sm"
            />
          </HStack>
        </Flex>

      </Wrapper>
    </Box>
  );
};

export default ViewAllStudentsComponent;
