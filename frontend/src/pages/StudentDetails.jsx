import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  Box,
  Container,
  Heading,
  Text,
  Spinner,
  Flex,
  Avatar,
  VStack,
  HStack,
  Divider,
  SimpleGrid,
  Card,
  CardBody,
  Badge,
  Button,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Link,
  Icon,
  Drawer,
  DrawerBody,
  DrawerOverlay,
  DrawerContent,
  DrawerCloseButton,
  useDisclosure,
  IconButton
} from '@chakra-ui/react';
import { ExternalLinkIcon, HamburgerIcon } from '@chakra-ui/icons';
import { 
  FaUser, 
  FaGraduationCap, 
  FaBriefcase, 
  FaCode, 
  FaCertificate, 
  FaArrowLeft,
  FaAddressCard,
  FaFileAlt,
  FaUsers,
  FaUniversity,
  FaBook,
  FaChalkboardTeacher,
  FaHistory,
  FaNewspaper,
  FaMedal
} from 'react-icons/fa';

const colors = {
  bg: {
    main: '#0b0e16',
    card: '#202531',
    hover: '#2a3040',
    border: '#4e5768',
  },
  text: {
    primary: '#e0e0e0',
    secondary: '#b0b0b0',
    muted: '#808080',
  },
  sections: {
    personal: { main: '#d99a2b', light: '#f3d48f', glow: '#e7b85e' }, // Amber
    contact: { main: '#e06a5f', light: '#f7b9b3', glow: '#ef938a' }, // Coral
    summary: { main: '#c8a100', light: '#f2de8a', glow: '#e0c24d' }, // Gold
    parents: { main: '#c94a6a', light: '#f2a9bb', glow: '#e07c95' }, // Rose
    
    program: { main: '#4aa3df', light: '#a7d5f2', glow: '#7bbcea' }, // Sky Blue
    education: { main: '#5a5fd6', light: '#a1a4f1', glow: '#7d81e6' }, // Indigo
    semesters: { main: '#8b5fd3', light: '#c5aaf4', glow: '#a884e8' }, // Violet
    
    internships: { main: '#2fb9b3', light: '#8be5df', glow: '#5fd1cc' }, // Teal
    trainings: { main: '#4ecb8d', light: '#aeeccd', glow: '#7fddb1' }, // Mint
    experience: { main: '#2f8f5f', light: '#8fd6b1', glow: '#5fb488' }, // Forest Green
    
    projects: { main: '#c05a9d', light: '#ebb0d2', glow: '#d985b8' }, // Magenta
    publications: { main: '#b5384a', light: '#ef9ca6', glow: '#d66b79' }, // Crimson
    
    certifications: { main: '#8ccf3f', light: '#c7f0a1', glow: '#a9e06d' }, // Lime
    activities: { main: '#2fb9b3', light: '#8be5df', glow: '#5fd1cc' }, // Teal (Reuse)
  }
};

const StudentDetails = () => {
  const { id } = useParams(); // USN
  const navigate = useNavigate();
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState('personal');
  const { isOpen, onOpen, onClose } = useDisclosure();

  const user = useMemo(() => {
    try {
      const raw = localStorage.getItem('currentUser');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    if (!user || user.role_name !== 'sudo_admin') {
      navigate('/login');
      return;
    }

    const fetchDetails = async () => {
      try {
        const res = await axios.get(`/admin/students/${id}`, {
          headers: { 'x-user-email': user.rvu_email }
        });
        setStudent(res.data.student);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchDetails();
  }, [id, user, navigate]);

  if (loading) {
    return (
      <Flex justify="center" align="center" minH="100vh">
        <Spinner size="xl" color="brand.gold" />
      </Flex>
    );
  }

  if (!student) {
    return (
      <Box p={8} textAlign="center">
        <Heading>Student Not Found</Heading>
        <Button mt={4} onClick={() => navigate('/admin/all-students')}>Go Back</Button>
      </Box>
    );
  }

  // Helper to safely get data
  const getVal = (val) => (val === null || val === undefined || val === '') ? '-' : val;

  // Components for Layout
  const SectionHeader = ({ children, color = colors.sections.personal.main }) => (
    <Heading 
      size="md" 
      mb={4} 
      color={color} 
      borderBottom="2px solid" 
      borderColor={color} 
      pb={2} 
      display="inline-block"
      textShadow={`0 0 10px ${color}40`}
    >
      {children}
    </Heading>
  );

  const KeyValueRow = ({ label, value, isLink = false, accentColor = 'blue.300' }) => (
    <Box mb={3}>
      <Text fontSize="xs" color={colors.text.muted} fontWeight="bold" textTransform="uppercase" letterSpacing="wide">
        {label}
      </Text>
      {isLink && value && value !== '-' ? (
        <Link href={value} isExternal color={accentColor} fontSize="sm" _hover={{ textDecoration: 'underline', textShadow: `0 0 8px ${accentColor}` }}>
          {value} <ExternalLinkIcon mx="2px" />
        </Link>
      ) : (
        <Text fontSize="sm" color={colors.text.primary} minH="1.5em" fontWeight="medium">
          {getVal(value)}
        </Text>
      )}
      <Divider mt={2} borderColor={colors.bg.border} opacity={0.3} />
    </Box>
  );

  const DataTable = ({ columns, data, emptyMessage = "No records found", accentColor }) => (
    <Box overflowX="auto" border="1px solid" borderColor={colors.bg.border} borderRadius="md" bg={colors.bg.card}>
      <Table variant="simple" size="sm">
        <Thead bg={colors.bg.hover}>
          <Tr>
            {columns.map((col) => (
              <Th key={col.key} py={3} color={colors.text.muted} borderColor={colors.bg.border}>{col.label}</Th>
            ))}
          </Tr>
        </Thead>
        <Tbody>
          {data && data.length > 0 ? (
            data.map((row, idx) => (
              <Tr key={row.id || idx} _hover={{ bg: colors.bg.hover }}>
                {columns.map((col) => (
                  <Td key={col.key} py={3} color={colors.text.secondary} borderColor={colors.bg.border}>
                    {col.isLink ? (
                      row[col.key] ? (
                        <Link href={row[col.key]} isExternal color={accentColor}>
                          View <ExternalLinkIcon mx="2px" />
                        </Link>
                      ) : '-'
                    ) : (
                      getVal(row[col.key])
                    )}
                  </Td>
                ))}
              </Tr>
            ))
          ) : (
            <Tr>
              <Td colSpan={columns.length} textAlign="center" py={4} color={colors.text.muted} borderColor={colors.bg.border}>
                {emptyMessage}
              </Td>
            </Tr>
          )}
        </Tbody>
      </Table>
    </Box>
  );

  // Extract Relations
  const comm = Array.isArray(student.student_profile_communication) 
    ? student.student_profile_communication[0] 
    : student.student_profile_communication || {};
    
  const profile = student.student_profile_details || {}; 
  const profileDetails = Array.isArray(profile) ? profile[0] : profile;

  // Sidebar Items
  const menuItems = [
    { id: 'personal', label: 'Personal Details', icon: FaUser, color: colors.sections.personal },
    { id: 'contact', label: 'Contact Info', icon: FaAddressCard, color: colors.sections.contact },
    { id: 'summary', label: 'Profile Summary', icon: FaFileAlt, color: colors.sections.summary },
    { id: 'parents', label: 'Parent Details', icon: FaUsers, color: colors.sections.parents },
    
    { id: 'program', label: 'Program Info', icon: FaUniversity, color: colors.sections.program },
    { id: 'education', label: 'Education History', icon: FaGraduationCap, color: colors.sections.education },
    { id: 'semesters', label: 'Semester Academics', icon: FaBook, color: colors.sections.semesters },
    
    { id: 'internships', label: 'Internships', icon: FaBriefcase, color: colors.sections.internships },
    { id: 'trainings', label: 'Trainings', icon: FaChalkboardTeacher, color: colors.sections.trainings },
    { id: 'experience', label: 'Other Experience', icon: FaHistory, color: colors.sections.experience },
    
    { id: 'projects', label: 'Projects', icon: FaCode, color: colors.sections.projects },
    { id: 'publications', label: 'Publications', icon: FaNewspaper, color: colors.sections.publications },
    
    { id: 'certifications', label: 'Certifications', icon: FaCertificate, color: colors.sections.certifications },
    { id: 'activities', label: 'Extra-Curriculars', icon: FaMedal, color: colors.sections.activities },
  ];

  const SidebarItem = ({ item, isActive, onClick }) => (
    <Flex
      align="center"
      p={3}
      mx={2}
      mb={2}
      borderRadius="lg"
      cursor="pointer"
      bg={isActive ? colors.bg.hover : 'transparent'}
      color={isActive ? item.color.main : colors.text.muted}
      borderLeft={isActive ? `4px solid ${item.color.main}` : '4px solid transparent'}
      fontWeight={isActive ? 'bold' : 'normal'}
      _hover={{ 
        bg: colors.bg.hover, 
        color: item.color.light,
        textShadow: `0 0 8px ${item.color.glow}`
      }}
      transition="all 0.2s"
      onClick={onClick}
    >
      <Icon as={item.icon} boxSize={5} mr={4} />
      <Text fontSize="md">{item.label}</Text>
    </Flex>
  );

  return (
    <Flex minH="100vh" bg={colors.bg.main}>
      {/* Sidebar Navigation */}
      <Box 
        w="280px" 
        bg={colors.bg.main} 
        borderRight="1px solid" 
        borderColor={colors.bg.border} 
        pos="sticky" 
        h="100vh" 
        top={0}
        overflowY="auto"
        css={{ '&::-webkit-scrollbar': { display: 'none' } }}
        py={6}
        display={{ base: 'none', lg: 'block' }}
      >
        <VStack align="stretch" spacing={1}>
          <Box px={6} mb={8}>
             <Button 
                leftIcon={<Icon as={FaArrowLeft} />} 
                variant="ghost" 
                size="sm" 
                onClick={() => navigate('/admin/all-students')}
                mb={4}
                color={colors.text.muted}
                _hover={{ color: colors.text.primary, bg: colors.bg.hover }}
              >
                Back to List
              </Button>
              <Heading size="md" letterSpacing="tight" color={colors.text.primary}>Student Profile</Heading>
          </Box>
          
          {menuItems.map((item) => (
            <SidebarItem 
              key={item.id} 
              item={item} 
              isActive={activeSection === item.id} 
              onClick={() => setActiveSection(item.id)} 
            />
          ))}
        </VStack>
      </Box>

      {/* Mobile Header */}
      <Box 
        display={{ base: 'flex', lg: 'none' }} 
        bg={colors.bg.main} 
        p={4} 
        alignItems="center" 
        justifyContent="space-between" 
        borderBottom="1px solid" 
        borderColor={colors.bg.border}
        position="sticky"
        top={0}
        zIndex={20}
      >
        <HStack>
          <IconButton 
            icon={<HamburgerIcon />} 
            onClick={onOpen} 
            variant="ghost" 
            aria-label="Open Menu"
            color={colors.text.primary}
            _hover={{ bg: colors.bg.hover }}
          />
          <Heading size="sm" color={colors.text.primary}>Student Profile</Heading>
        </HStack>
        <Button 
          leftIcon={<Icon as={FaArrowLeft} />} 
          size="sm" 
          onClick={() => navigate('/admin/all-students')}
          variant="ghost"
          color={colors.text.muted}
          _hover={{ color: colors.text.primary }}
        >
          Back
        </Button>
      </Box>

      {/* Mobile Drawer */}
      <Drawer isOpen={isOpen} placement="left" onClose={onClose}>
        <DrawerOverlay />
        <DrawerContent bg={colors.bg.card}>
          <DrawerCloseButton color={colors.text.primary} />
          <DrawerBody py={8} bg={colors.bg.main}>
            <VStack align="stretch" spacing={2}>
              <Heading size="md" mb={6} px={2} color={colors.text.primary}>Sections</Heading>
              {menuItems.map((item) => (
                <SidebarItem 
                  key={item.id} 
                  item={item} 
                  isActive={activeSection === item.id} 
                  onClick={() => {
                    setActiveSection(item.id);
                    onClose();
                  }} 
                />
              ))}
            </VStack>
          </DrawerBody>
        </DrawerContent>
      </Drawer>

      {/* Main Content Area */}
      <Box 
        flex="1" 
        p={{ base: 4, md: 8 }}
      >
        <Container maxW="container.xl" px={0}>
          {/* Top Profile Section (Instagram Style) */}
          <Box mb={10} px={{ base: 2, md: 8 }} py={6} borderBottom="1px solid" borderColor={colors.bg.border}>
            <Flex direction={{ base: 'column', md: 'row' }} align={{ base: 'center', md: 'start' }} gap={{ base: 8, md: 12 }}>
              
              {/* Avatar (Profile Picture) */}
              <Box position="relative" mt={{ base: 0, md: 2 }}>
                <Avatar 
                  size="2xl" 
                  w={{ base: "130px", md: "160px" }}
                  h={{ base: "130px", md: "160px" }}
                  name={student.full_name} 
                  src={student.profile_image} 
                  bg={colors.bg.card}
                  border="4px solid"
                  borderColor={colors.bg.main}
                />
                {/* Gradient Ring (Story-like) */}
                <Box 
                  position="absolute" 
                  top="-6px" left="-6px" right="-6px" bottom="-6px" 
                  borderRadius="full" 
                  border="2px solid" 
                  borderColor={colors.sections[activeSection]?.main || colors.text.muted}
                  zIndex={-1}
                  boxShadow={`0 0 20px ${colors.sections[activeSection]?.glow || '#ffffff'}30`}
                />
              </Box>

              {/* Profile Info */}
              <VStack align={{ base: 'center', md: 'start' }} spacing={5} flex={1} w="100%">
                
                {/* Row 1: Name */}
                <Flex align="center" gap={4} direction={{ base: 'column', md: 'row' }} w="100%">
                  <Heading 
                    size="lg" 
                    fontWeight="600" 
                    fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
                    color={colors.text.primary} 
                    letterSpacing="wide"
                  >
                    {student.full_name}
                  </Heading>
                </Flex>

                {/* Row 2: Bio/Details (Instagram Style) */}
                <VStack align={{ base: 'center', md: 'start' }} spacing={1} mt={1} w="100%">
                  {/* USN as 'Category' */}
                  <Text fontWeight="600" fontSize="md" color={colors.text.secondary}>
                    {student.usn}
                  </Text>
                  
                  {/* School & Batch */}
                  <Text fontSize="sm" color={colors.text.primary}>
                     {student.school_name} • Batch {student.year_of_joining}
                  </Text>
                  
                  {/* Program */}
                  <Text fontSize="sm" color={colors.text.primary}>
                     {student.programs?.name} {student.specializations ? `(${student.specializations.name})` : ''}
                  </Text>
                  
                  {/* Summary */}
                  <Text fontSize="sm" color={colors.text.primary}>
                     {profileDetails?.brief_summary || 'Student at RV University'}
                  </Text>
                </VStack>

              </VStack>
            </Flex>
          </Box>

          {/* Content Sections */}
          <Box bg={colors.bg.card} p={8} borderRadius="xl" shadow="lg" border="1px solid" borderColor={colors.bg.border} minH="500px">
            
            {activeSection === 'personal' && (
              <Box>
                <SectionHeader color={colors.sections.personal.main}>Personal Details</SectionHeader>
                <SimpleGrid columns={{ base: 1, md: 2 }} spacing={6}>
                  <Box>
                    <KeyValueRow label="Full Name" value={student.full_name} />
                    <KeyValueRow label="Date of Birth" value={student.date_of_birth} />
                    <KeyValueRow label="Blood Group" value={student.blood_group} />
                  </Box>
                  <Box>
                    <KeyValueRow label="Marital Status" value={student.marital_status} />
                    <KeyValueRow label="Languages Known" value={student.languages} />
                    <KeyValueRow label="Specially Abled" value={student.specially_abled ? 'Yes' : 'No'} />
                  </Box>
                </SimpleGrid>
              </Box>
            )}

            {activeSection === 'contact' && (
              <Box>
                <SectionHeader color={colors.sections.contact.main}>Contact Information</SectionHeader>
                <KeyValueRow label="College Email" value={comm.college_email} />
                <KeyValueRow label="Personal Email" value={comm.personal_email} />
                <KeyValueRow label="Phone Number" value={comm.phone_number ? `${comm.phone_country_code || ''} ${comm.phone_number}` : ''} />
                <KeyValueRow label="Social Links" value={comm.links ? JSON.stringify(comm.links) : '-'} />
              </Box>
            )}

            {activeSection === 'summary' && (
              <Box>
                <SectionHeader color={colors.sections.summary.main}>Profile Summary</SectionHeader>
                <KeyValueRow label="Brief Summary" value={profileDetails?.brief_summary} />
                <KeyValueRow label="Key Expertise" value={profileDetails?.key_expertise} />
                <KeyValueRow label="Hobbies / Interests" value={profileDetails?.hobbies_interests} />
                <KeyValueRow label="Career Objective" value={profileDetails?.career_objective} />
                <KeyValueRow label="Dream Company" value={profileDetails?.dream_company} />
                <KeyValueRow label="Dream Package" value={profileDetails?.dream_package} />
              </Box>
            )}

            {activeSection === 'parents' && (
              <Box>
                <SectionHeader color={colors.sections.parents.main}>Parent Details</SectionHeader>
                {student.student_parent_details && student.student_parent_details.length > 0 ? (
                  student.student_parent_details.map((parent, idx) => (
                    <Box key={idx} mb={4} p={4} bg={colors.bg.main} borderRadius="md" border="1px dashed" borderColor={colors.bg.border}>
                      <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
                        <KeyValueRow label="Relation" value={parent.parent_type} />
                        <KeyValueRow label="Name" value={parent.name} />
                        <KeyValueRow label="Occupation" value={parent.occupation} />
                        <KeyValueRow label="Organization" value={parent.organisation} />
                        <KeyValueRow label="Contact" value={parent.phone_number} />
                      </SimpleGrid>
                    </Box>
                  ))
                ) : (
                  <Text color={colors.text.muted}>No parent details available.</Text>
                )}
              </Box>
            )}

            {activeSection === 'program' && (
              <Box>
                <SectionHeader color={colors.sections.program.main}>Program Info</SectionHeader>
                <SimpleGrid columns={{ base: 1, md: 2 }} spacing={6}>
                  <KeyValueRow label="School" value={student.school_name} />
                  <KeyValueRow label="Program" value={student.programs?.name} />
                  <KeyValueRow label="Specialization" value={student.specializations?.name} />
                  <KeyValueRow label="Major" value={student.majors?.name} />
                  <KeyValueRow label="Minor" value={student.minors?.name} />
                  <KeyValueRow label="Year of Joining" value={student.year_of_joining} />
                </SimpleGrid>
              </Box>
            )}

            {activeSection === 'education' && (
              <Box>
                <SectionHeader color={colors.sections.education.main}>Education History</SectionHeader>
                <DataTable 
                  columns={[
                    { label: 'Level', key: 'education_level' },
                    { label: 'Institute', key: 'institute_name' },
                    { label: 'Board/Univ', key: 'board_or_university' },
                    { label: 'Year', key: 'year_of_passing' },
                    { label: 'Result Type', key: 'result_type' },
                    { label: 'Result', key: 'result' },
                    { label: 'Gap Duration', key: 'gap_duration_months' }
                  ]}
                  data={student.student_education_history}
                  accentColor={colors.sections.education.light}
                />
              </Box>
            )}

            {activeSection === 'semesters' && (
              <Box>
                <SectionHeader color={colors.sections.semesters.main}>Semester Academics</SectionHeader>
                <DataTable 
                  columns={[
                    { label: 'Year', key: 'academic_year' },
                    { label: 'Semester', key: 'semester' },
                    { label: 'SGPA', key: 'result_in_sgpa' },
                    { label: 'Live Backlogs', key: 'live_backlogs' },
                    { label: 'Closed Backlogs', key: 'closed_backlogs' },
                    { label: 'Uploaded At', key: 'uploaded_at' }
                  ]}
                  data={student.student_semester_academics}
                  accentColor={colors.sections.semesters.light}
                />
              </Box>
            )}

            {activeSection === 'internships' && (
              <Box>
                <SectionHeader color={colors.sections.internships.main}>Internships</SectionHeader>
                <DataTable 
                  columns={[
                    { label: 'Role', key: 'job_role' },
                    { label: 'Organization', key: 'organization' },
                    { label: 'Start Date', key: 'start_date' },
                    { label: 'End Date', key: 'end_date' },
                    { label: 'Duration (Months)', key: 'duration_months' },
                    { label: 'Stipend', key: 'stipend' },
                    { label: 'Location', key: 'location' },
                    { label: 'Proof', key: 'proof_document', isLink: true }
                  ]}
                  data={student.student_internships}
                  accentColor={colors.sections.internships.light}
                />
              </Box>
            )}

            {activeSection === 'trainings' && (
              <Box>
                <SectionHeader color={colors.sections.trainings.main}>Trainings</SectionHeader>
                <DataTable 
                  columns={[
                    { label: 'Title', key: 'title' },
                    { label: 'Institution', key: 'institution' },
                    { label: 'Type', key: 'training_type' },
                    { label: 'Start Date', key: 'start_date' },
                    { label: 'End Date', key: 'end_date' },
                    { label: 'Skills', key: 'skills' }
                  ]}
                  data={student.student_trainings}
                  accentColor={colors.sections.trainings.light}
                />
              </Box>
            )}

            {activeSection === 'experience' && (
              <Box>
                <SectionHeader color={colors.sections.experience.main}>Other Experiences</SectionHeader>
                <DataTable 
                  columns={[
                    { label: 'Title', key: 'title' },
                    { label: 'Organization', key: 'organization' },
                    { label: 'Start Date', key: 'start_date' },
                    { label: 'End Date', key: 'end_date' },
                    { label: 'Skills', key: 'skills' },
                    { label: 'Description', key: 'description' }
                  ]}
                  data={student.student_other_experiences}
                  accentColor={colors.sections.experience.light}
                />
              </Box>
            )}

            {activeSection === 'projects' && (
              <Box>
                <SectionHeader color={colors.sections.projects.main}>Projects</SectionHeader>
                <SimpleGrid columns={{ base: 1, md: 2 }} spacing={6}>
                  {student.student_projects && student.student_projects.length > 0 ? (
                    student.student_projects.map((proj, idx) => (
                      <Box key={idx} p={6} border="1px solid" borderColor={colors.bg.border} borderRadius="md" bg={colors.bg.main}>
                        <Heading size="sm" mb={4} color={colors.sections.projects.light}>{proj.title}</Heading>
                        <KeyValueRow label="Mentor" value={proj.mentor_name} />
                        <KeyValueRow label="Skills" value={proj.skills} />
                        <KeyValueRow label="Description" value={proj.description} />
                        <KeyValueRow label="Link" value={proj.project_link} isLink accentColor={colors.sections.projects.light} />
                      </Box>
                    ))
                  ) : (
                    <Text color={colors.text.muted}>No projects listed.</Text>
                  )}
                </SimpleGrid>
              </Box>
            )}

            {activeSection === 'publications' && (
              <Box>
                <SectionHeader color={colors.sections.publications.main}>Publications</SectionHeader>
                <DataTable 
                  columns={[
                    { label: 'Title', key: 'title' },
                    { label: 'Publication Name', key: 'publication_name' },
                    { label: 'Type', key: 'publication_type' },
                    { label: 'Date', key: 'publication_date' },
                    { label: 'Authors', key: 'author_count' },
                    { label: 'Mentor', key: 'mentor_name' },
                    { label: 'Evidence', key: 'evidence_document', isLink: true }
                  ]}
                  data={student.student_publications}
                  accentColor={colors.sections.publications.light}
                />
              </Box>
            )}

            {activeSection === 'certifications' && (
              <Box>
                <SectionHeader color={colors.sections.certifications.main}>Certifications</SectionHeader>
                <DataTable 
                  columns={[
                    { label: 'Title', key: 'title' },
                    { label: 'Organization', key: 'organization' },
                    { label: 'Type', key: 'certification_type' },
                    { label: 'Score', key: 'score' },
                    { label: 'Issue Date', key: 'issue_date' },
                    { label: 'Expiry Date', key: 'expiry_date' },
                    { label: 'Proof', key: 'proof_document', isLink: true }
                  ]}
                  data={student.student_certifications}
                  accentColor={colors.sections.certifications.light}
                />
              </Box>
            )}

            {activeSection === 'activities' && (
              <Box>
                <SectionHeader color={colors.sections.activities.main}>Extra-Curricular Activities</SectionHeader>
                <DataTable 
                  columns={[
                    { label: 'Activity', key: 'activity_name' },
                    { label: 'Type', key: 'activity_type' },
                    { label: 'Role', key: 'role' },
                    { label: 'Organization', key: 'organization' },
                    { label: 'Start Date', key: 'start_date' },
                    { label: 'Achievements', key: 'achievements' },
                    { label: 'Proof', key: 'proof_document', isLink: true }
                  ]}
                  data={student.student_extra_curricular_activities}
                  accentColor={colors.sections.activities.light}
                />
              </Box>
            )}

          </Box>
        </Container>
      </Box>
    </Flex>
  );
};

export default StudentDetails;
