import { getSupabaseClient } from '../database/supabase.js';
import XLSX from 'xlsx';
import bcrypt from 'bcryptjs';

export const getHierarchy = async (req, res) => {
  try {
    const supabase = getSupabaseClient();
    const { data: universities, error: uniErr } = await supabase
      .from('universities')
      .select('id, name, logo')
      .order('name', { ascending: true });
    if (uniErr) return res.status(400).json({ error: uniErr.message });

    const { data: schools, error: schErr } = await supabase
      .from('schools')
      .select('id, name, abbreviation, university_id')
      .order('name', { ascending: true });
    if (schErr) return res.status(400).json({ error: schErr.message });

    const { data: programs, error: progErr } = await supabase
      .from('programs')
      .select('id, name, graduation_level, school_name')
      .order('name', { ascending: true });
    if (progErr) return res.status(400).json({ error: progErr.message });

    const schoolsByUni = new Map();
    const schoolNameToId = {};
    for (const s of schools) {
      const arr = schoolsByUni.get(s.university_id) || [];
      arr.push({ ...s, programs: [] });
      schoolsByUni.set(s.university_id, arr);
      schoolNameToId[s.name] = s.id;
    }
    const programsBySchool = new Map();
    for (const p of programs) {
      const sId = schoolNameToId[p.school_name];
      if (sId) {
        const arr = programsBySchool.get(sId) || [];
        arr.push(p);
        programsBySchool.set(sId, arr);
      }
    }
    for (const [uniId, arr] of schoolsByUni.entries()) {
      for (const s of arr) {
        s.programs = programsBySchool.get(s.id) || [];
      }
    }
    const result = universities.map(u => ({
      ...u,
      schools: schoolsByUni.get(u.id) || []
    }));
    return res.status(200).json({ universities: result });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const getRoles = async (req, res) => {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('roles')
      .select('*')
      .order('name', { ascending: true });
    
    if (error) return res.status(400).json({ error: error.message });
    return res.status(200).json({ roles: data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const getUsersByRole = async (req, res) => {
  try {
    const { roleId } = req.params;
    const supabase = getSupabaseClient();
    
    const { data, error } = await supabase
      .from('user_login')
      .select('id, usn, rvu_email, created_at, roles(name)')
      .eq('role_id', roleId)
      .order('created_at', { ascending: false });

    if (error) return res.status(400).json({ error: error.message });
    return res.status(200).json({ users: data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const bulkCreateStudentLogins = async (req, res) => {
  try {
    const supabase = getSupabaseClient();
    
    // 1. Get student role ID
    const { data: roleData, error: roleError } = await supabase
      .from('roles')
      .select('id')
      .eq('name', 'student') // Lowercase 'student' based on assumption, or 'Student'
      // It's safer to try case insensitive or assume consistent naming. 
      // Existing code uses 'sudo_admin', so 'student' is likely.
      .ilike('name', 'student')
      .maybeSingle();
      
    if (roleError || !roleData) return res.status(400).json({ error: 'Student role not found' });
    const studentRoleId = roleData.id;

    // 2. Get all students
    const { data: allStudents, error: allStudError } = await supabase
      .from('students_personal_details')
      .select(`
        usn,
        student_profile_communication ( college_email )
      `);
      
    if (allStudError) return res.status(400).json({ error: allStudError.message });

    // 3. Get existing logins
    const { data: existingLogins, error: loginError } = await supabase
      .from('user_login')
      .select('usn');
      
    if (loginError) return res.status(400).json({ error: loginError.message });
    
    const existingUSNs = new Set(existingLogins.map(u => u.usn && u.usn.toLowerCase()).filter(Boolean));
    
    // 4. Filter students without login
    const newLogins = [];
    const defaultPassword = 'welcome@123';
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(defaultPassword, salt);
    
    for (const stud of allStudents) {
      if (stud.usn && !existingUSNs.has(stud.usn.toLowerCase())) {
         const comm = Array.isArray(stud.student_profile_communication) 
            ? stud.student_profile_communication[0] 
            : stud.student_profile_communication;
         const email = comm?.college_email;
         
         if (email) {
             newLogins.push({
                 usn: stud.usn,
                 rvu_email: email,
                 password_hash: hashedPassword,
                 role_id: studentRoleId
             });
         }
      }
    }
    
    if (newLogins.length === 0) {
        return res.status(200).json({ message: 'No new students to add', count: 0 });
    }
    
    // 5. Bulk insert
    const { error: insertError } = await supabase
        .from('user_login')
        .insert(newLogins);
        
    if (insertError) return res.status(400).json({ error: insertError.message });
    
    return res.status(201).json({ message: 'Logins created successfully', count: newLogins.length });

  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const createUser = async (req, res) => {
    try {
        const { email, password, roleId, usn, personal_email } = req.body;
        if (!email || !password || !roleId) {
            return res.status(400).json({ error: 'Email, password, and roleId are required' });
        }
        
        const supabase = getSupabaseClient();
        
        // If role is student, validate USN existence if provided
        // Or we can let the FK constraint handle it, but a pre-check is nicer?
        // Let's trust the FK constraint for now to keep it simple, or checking logic:
        // For now, just passing the data is step 1.
        
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        
        const { data, error } = await supabase
            .from('user_login')
            .insert([{
                rvu_email: email,
                personal_email: personal_email || null,
                password_hash: hashedPassword,
                role_id: roleId,
                usn: usn || null
            }])
            .select()
            .single();
            
        if (error) return res.status(400).json({ error: error.message });
        
        return res.status(201).json({ user: data });
    } catch (err) {
        return res.status(500).json({ error: err.message });
    }
};

export const getStudentsWithoutLogin = async (req, res) => {
  try {
    const { schoolName, programId } = req.query;
    const supabase = getSupabaseClient();

    // 1. Base query for students
    let query = supabase
      .from('students_personal_details')
      .select(`
        usn,
        full_name,
        school_name,
        program_id,
        student_profile_communication ( college_email, personal_email )
      `);

    if (schoolName) {
      query = query.eq('school_name', schoolName);
    }
    if (programId) {
      query = query.eq('program_id', programId);
    }

    const { data: students, error: studError } = await query;
    if (studError) return res.status(400).json({ error: studError.message });

    // 2. Get existing logins to filter
    const { data: logins, error: loginError } = await supabase
      .from('user_login')
      .select('usn');
    
    if (loginError) return res.status(400).json({ error: loginError.message });

    // Normalize USNs for comparison (assuming case-insensitive uniqueness)
    const existingUsns = new Set(
      logins
        .map(l => l.usn && l.usn.toLowerCase())
        .filter(Boolean)
    );

    // 3. Filter and Format
    const candidates = students
      .filter(s => s.usn && !existingUsns.has(s.usn.toLowerCase()))
      .map(s => {
        const comm = Array.isArray(s.student_profile_communication) 
          ? s.student_profile_communication[0] 
          : s.student_profile_communication;
        return {
          usn: s.usn,
          full_name: s.full_name,
          email: comm?.college_email || null,
          personal_email: comm?.personal_email || null
        };
      })
      .filter(s => s.email); // Only include if they have an email

    return res.status(200).json({ candidates });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const getStudentsFromExcel = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    
    const buf = req.file.buffer;
    const wb = XLSX.read(buf, { type: 'buffer' });
    const sheetName = wb.SheetNames[0];
    const sheet = wb.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(sheet);
    
    // Expecting a column 'usn' (case insensitive)
    const usnsRaw = data.map(row => {
      const keys = Object.keys(row);
      const usnKey = keys.find(k => k.toLowerCase() === 'usn');
      return usnKey ? row[usnKey] : null;
    }).filter(Boolean);
    
    if (usnsRaw.length === 0) {
      return res.status(400).json({ error: 'No USNs found in file. Please ensure there is a "usn" column.' });
    }

    const supabase = getSupabaseClient();
    
    // Fetch details for these USNs
    const { data: students, error: studError } = await supabase
      .from('students_personal_details')
      .select(`
        usn,
        full_name,
        student_profile_communication ( college_email, personal_email )
      `)
      .in('usn', usnsRaw);
      
    if (studError) return res.status(400).json({ error: studError.message });
    
    // Check for existing logins
    const { data: logins, error: loginError } = await supabase
      .from('user_login')
      .select('usn')
      .in('usn', usnsRaw);
      
    if (loginError) return res.status(400).json({ error: loginError.message });
    
    const existingUsns = new Set(logins.map(l => l.usn.toLowerCase()));
    
    const candidates = students
      .filter(s => !existingUsns.has(s.usn.toLowerCase()))
      .map(s => {
        const comm = Array.isArray(s.student_profile_communication) 
          ? s.student_profile_communication[0] 
          : s.student_profile_communication;
        return {
          usn: s.usn,
          full_name: s.full_name,
          email: comm?.college_email || null,
          personal_email: comm?.personal_email || null
        };
      })
      .filter(s => s.email);
      
    return res.status(200).json({ candidates, totalFound: students.length, alreadyHasLogin: existingUsns.size });
    
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const bulkCreateSelectedStudentLogins = async (req, res) => {
  try {
    const { students, password } = req.body; // students: [{ usn, email, personal_email }]
    
    if (!students || !Array.isArray(students) || students.length === 0) {
      return res.status(400).json({ error: 'No students provided' });
    }
    if (!password) {
      return res.status(400).json({ error: 'Password is required' });
    }

    const supabase = getSupabaseClient();

    // Get student role ID
    const { data: roleData, error: roleError } = await supabase
      .from('roles')
      .select('id')
      .ilike('name', 'student')
      .maybeSingle();

    if (roleError || !roleData) return res.status(400).json({ error: 'Student role not found' });
    const studentRoleId = roleData.id;

    // Filter out already existing USNs or Emails to prevent partial failure
    const usnsToCheck = students.map(s => s.usn);
    const emailsToCheck = students.map(s => s.email);

    const { data: existingLogins, error: checkError } = await supabase
      .from('user_login')
      .select('usn, rvu_email')
      .or(`usn.in.(${usnsToCheck.join(',')}),rvu_email.in.(${emailsToCheck.join(',')})`);

    if (checkError) {
        // If list is too long, OR syntax might fail. Fallback to just insert and let DB error? 
        // Or fetch all USNs. 
        // If usnsToCheck is huge, this query might fail.
        // Assuming reasonably sized batches (e.g. < 100). 
        // If large, we should skip this check or do it differently.
        console.error('Pre-check error', checkError);
    }
    
    const existingSet = new Set();
    if (existingLogins) {
        existingLogins.forEach(l => {
            if (l.usn) existingSet.add(l.usn.toLowerCase());
            if (l.rvu_email) existingSet.add(l.rvu_email.toLowerCase());
        });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newLogins = students
        .filter(s => !existingSet.has(s.usn.toLowerCase()) && !existingSet.has(s.email.toLowerCase()))
        .map(s => ({
          usn: s.usn,
          rvu_email: s.email,
          personal_email: s.personal_email || null,
          password_hash: hashedPassword,
          role_id: studentRoleId
        }));

    if (newLogins.length === 0) {
        return res.status(200).json({ message: 'No new students to add (all duplicates)', count: 0 });
    }

    const { error: insertError } = await supabase
      .from('user_login')
      .insert(newLogins);

    if (insertError) return res.status(400).json({ error: insertError.message });

    return res.status(201).json({ message: 'Logins created successfully', count: newLogins.length });

  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const createUniversity = async (req, res) => {
  try {
    const { name, logo } = req.body;
    if (!name) return res.status(400).json({ error: 'name required' });
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('universities')
      .insert([{ name, logo }])
      .select()
      .maybeSingle();
    if (error) return res.status(400).json({ error: error.message });
    return res.status(201).json({ university: data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const updateUniversity = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { name, logo } = req.body;
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('universities')
      .update({ name, logo })
      .eq('id', id)
      .select()
      .maybeSingle();
    if (error) return res.status(400).json({ error: error.message });
    return res.status(200).json({ university: data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const deleteUniversity = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('universities')
      .delete()
      .eq('id', id);
    if (error) {
      return res.status(409).json({ error: error.message });
    }
    return res.status(204).send();
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const createSchool = async (req, res) => {
  try {
    const { university_id, name, abbreviation } = req.body;
    if (!university_id || !name || !abbreviation) {
      return res.status(400).json({ error: 'university_id, name, abbreviation required' });
    }
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('schools')
      .insert([{ university_id, name, abbreviation }])
      .select()
      .maybeSingle();
    if (error) return res.status(400).json({ error: error.message });
    return res.status(201).json({ school: data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const updateSchool = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { name, abbreviation } = req.body;
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('schools')
      .update({ name, abbreviation })
      .eq('id', id)
      .select()
      .maybeSingle();
    if (error) return res.status(400).json({ error: error.message });
    return res.status(200).json({ school: data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const deleteSchool = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('schools')
      .delete()
      .eq('id', id);
    if (error) return res.status(409).json({ error: error.message });
    return res.status(204).send();
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const createProgram = async (req, res) => {
  try {
    const { school_id, name, graduation_level, remarks } = req.body;
    if (!school_id || !name || !graduation_level) {
      return res.status(400).json({ error: 'school_id, name, graduation_level required' });
    }
    const supabase = getSupabaseClient();
    
    // Get school name from id
    const { data: school, error: sErr } = await supabase
      .from('schools')
      .select('name')
      .eq('id', school_id)
      .single();
      
    if (sErr || !school) return res.status(400).json({ error: 'Invalid school_id' });

    const { data, error } = await supabase
      .from('programs')
      .insert([{ school_name: school.name, name, graduation_level, remarks }])
      .select()
      .maybeSingle();
    if (error) return res.status(400).json({ error: error.message });
    return res.status(201).json({ program: data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const updateProgram = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { name, graduation_level, remarks } = req.body;
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('programs')
      .update({ name, graduation_level, remarks })
      .eq('id', id)
      .select()
      .maybeSingle();
    if (error) return res.status(400).json({ error: error.message });
    return res.status(200).json({ program: data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const deleteProgram = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('programs')
      .delete()
      .eq('id', id);
    if (error) return res.status(409).json({ error: error.message });
    return res.status(204).send();
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const getProgramStudents = async (req, res) => {
  try {
    const programId = Number(req.params.id);
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('students_personal_details')
      .select('usn, full_name, gender, profile_image, school_name, specialization_id, minor_id, major_id')
      .eq('program_id', programId)
      .order('full_name', { ascending: true });
    if (error) return res.status(400).json({ error: error.message });
    return res.status(200).json({ students: data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const bulkUpsertProgramStudents = async (req, res) => {
  try {
    const programId = Number(req.params.id);
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    const buf = req.file.buffer;
    const name = req.file.originalname.toLowerCase();
    let rows = [];
    if (name.endsWith('.csv')) {
      const text = buf.toString('utf-8');
      const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);
      const headers = lines[0].split(',').map(h => h.trim());
      const required = ['usn', 'full_name', 'gender'];
      for (const r of required) {
        if (!headers.includes(r)) {
          return res.status(400).json({ error: `Missing required column: ${r}` });
        }
      }
      for (let i = 1; i < lines.length; i++) {
        const vals = lines[i].split(',').map(v => v.trim());
        const row = {};
        headers.forEach((h, idx) => row[h] = vals[idx]);
        rows.push(row);
      }
    } else if (name.endsWith('.xlsx')) {
      const wb = XLSX.read(buf, { type: 'buffer' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
      const required = ['usn', 'full_name', 'gender'];
      for (const r of required) {
        if (!rows.length || !(r in rows[0])) {
          return res.status(400).json({ error: `Missing required column: ${r}` });
        }
      }
    } else {
      return res.status(400).json({ error: 'Unsupported file type. Use CSV or XLSX' });
    }

    const allowedGenders = new Set(['Male', 'Female', 'Other', 'M', 'F', 'O']);
    const seenUsn = new Set();
    const toUpsert = [];
    const errors = [];

    for (let idx = 0; idx < rows.length; idx++) {
      const r = rows[idx];
      const usn = String(r.usn || '').trim();
      const full_name = String(r.full_name || '').trim();
      const gender = String(r.gender || '').trim();
      const profile_image = String(r.profile_image || '').trim();

      if (!usn) {
        errors.push({ row: idx + 2, error: 'usn is required' });
        continue;
      }
      if (!full_name) {
        errors.push({ row: idx + 2, error: 'full_name is required' });
        continue;
      }
      if (!gender || !allowedGenders.has(gender)) {
        errors.push({ row: idx + 2, error: 'gender must be Male/Female/Other (or M/F/O)' });
        continue;
      }
      if (seenUsn.has(usn)) {
        errors.push({ row: idx + 2, error: 'duplicate usn in file' });
        continue;
      }
      seenUsn.add(usn);

      toUpsert.push({
        usn,
        full_name,
        gender: gender.length === 1 ? (gender === 'M' ? 'Male' : gender === 'F' ? 'Female' : 'Other') : gender,
        profile_image: profile_image || null,
        program_id: programId,
      });
    }

    if (toUpsert.length === 0) {
      return res.status(400).json({ error: 'No valid rows to upload', details: errors });
    }

    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('students_personal_details')
      .upsert(toUpsert, { onConflict: 'usn' })
      .select('usn');

    if (error) {
      return res.status(400).json({ error: error.message, details: errors });
    }

    return res.status(200).json({
      message: 'Upload processed',
      inserted_or_updated: data.length,
      errors,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const getStudentStats = async (req, res) => {
  try {
    const supabase = getSupabaseClient();
    
    // 1. Get all students (minimal fields)
    const { data: students, error: stuErr } = await supabase
      .from('students_personal_details')
      .select('school_name, program_id');
      
    if (stuErr) {
      console.error('Error fetching students:', stuErr);
      return res.status(400).json({ error: stuErr.message });
    }

    // 2. Get Hierarchy (Schools and Programs)
    const { data: schools, error: schErr } = await supabase
      .from('schools')
      .select('id, name');
    if (schErr) {
      console.error('Error fetching schools:', schErr);
      return res.status(400).json({ error: schErr.message });
    }
    
    const { data: programs, error: progErr } = await supabase
      .from('programs')
      .select('id, name, school_name');
    if (progErr) {
      console.error('Error fetching programs:', progErr);
      return res.status(400).json({ error: progErr.message });
    }

    // 3. Process Counts
    const totalStudents = students.length;
    const schoolCounts = {}; // id -> count
    const programCounts = {}; // id -> count
    
    // Create lookups
    const schoolNameToId = {}; // school_name -> school_id
    schools.forEach(s => {
      schoolNameToId[s.name] = s.id;
    });

    const programToSchool = {}; // program_id -> school_id
    // Also resolve school_id for programs since they only have school_name
    programs.forEach(p => {
      const sId = schoolNameToId[p.school_name];
      p.resolved_school_id = sId; // Attach for later use
      if (sId) {
        programToSchool[p.id] = sId;
      }
    });

    students.forEach(s => {
      // Program count
      if (s.program_id) {
        programCounts[s.program_id] = (programCounts[s.program_id] || 0) + 1;
        
        // Derived School count from program
        const schoolId = programToSchool[s.program_id];
        if (schoolId) {
          schoolCounts[schoolId] = (schoolCounts[schoolId] || 0) + 1;
        } else if (s.school_name) {
           // Fallback to name if program mapping fails but name exists
           const sId = schoolNameToId[s.school_name];
           if (sId) schoolCounts[sId] = (schoolCounts[sId] || 0) + 1;
        }
      }
      // Fallback: Use direct school_name if available and no program
      else if (s.school_name) {
         const sId = schoolNameToId[s.school_name];
         if (sId) {
           schoolCounts[sId] = (schoolCounts[sId] || 0) + 1;
         }
      }
    });

    // 4. Build Result Structure
    // Group programs by school_id
    const programsBySchoolId = {};
    programs.forEach(p => {
      const sId = p.resolved_school_id;
      if (sId) {
        if (!programsBySchoolId[sId]) programsBySchoolId[sId] = [];
        programsBySchoolId[sId].push({
          id: p.id,
          name: p.name,
          count: programCounts[p.id] || 0
        });
      }
    });

    // Sort programs by count desc within each school
    Object.values(programsBySchoolId).forEach(list => list.sort((a, b) => b.count - a.count));

    const stats = schools.map(s => {
      return {
        id: s.id,
        name: s.name,
        count: schoolCounts[s.id] || 0,
        programs: programsBySchoolId[s.id] || []
      };
    });
    
    // Sort schools by count desc
    stats.sort((a, b) => b.count - a.count);

    return res.status(200).json({
      totalStudents,
      schoolStats: stats
    });

  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const getStudentDetails = async (req, res) => {
  try {
    const { id } = req.params; // This is the USN
    const supabase = getSupabaseClient();
    
    const { data: student, error } = await supabase
      .from('students_personal_details')
      .select(`
        *,
        programs (id, name),
        specializations (id, name),
        majors (id, name),
        minors (id, name),
        student_profile_communication (*),
        student_education_history (*),
        student_parent_details (*),
        student_profile_details (*),
        student_certifications (*),
        student_extra_curricular_activities (*),
        student_internships (*),
        student_other_experiences (*),
        student_projects (*),
        student_publications (*),
        student_semester_academics (*),
        student_trainings (*)
      `)
      .eq('usn', id)
      .single();

    if (error) {
      return res.status(404).json({ error: 'Student not found' });
    }

    return res.status(200).json({ student });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const getAllStudents = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || '';
    
    // Handle multi-select filters (comma-separated)
    const schools = req.query.school ? req.query.school.split(',').filter(Boolean) : [];
    const programs = req.query.program ? req.query.program.split(',').filter(Boolean) : [];
    const years = req.query.year ? req.query.year.split(',').filter(Boolean) : [];
    
    const isExport = req.query.export === 'true';
    
    const offset = (page - 1) * limit;

    const supabase = getSupabaseClient();
    
    let query = supabase
      .from('students_personal_details')
      .select(`
        *,
        programs (id, name),
        student_profile_communication (personal_email, college_email, phone_number)
      `, { count: 'exact' });

    if (search) {
      // Search on USN, Full Name, School Name
      query = query.or(`usn.ilike.%${search}%,full_name.ilike.%${search}%`);
    }
    
    if (schools.length > 0) {
      query = query.in('school_name', schools);
    }
    
    if (programs.length > 0) {
      query = query.in('program_id', programs);
    }
    
    if (years.length > 0) {
      query = query.in('year_of_joining', years);
    }

    // Apply sorting
    query = query.order('full_name', { ascending: true });

    // Apply pagination only if not exporting
    let students, error, count;
    
    if (isExport) {
      const result = await query;
      students = result.data;
      error = result.error;
      count = students ? students.length : 0;
    } else {
      const result = await query.range(offset, offset + limit - 1);
      students = result.data;
      error = result.error;
      count = result.count;
    }

    if (error) {
      console.error('Error fetching students:', error);
      return res.status(400).json({ error: error.message });
    }

    const result = students.map(s => {
      // Handle potential array or object for joined relations
      const comm = Array.isArray(s.student_profile_communication) 
        ? s.student_profile_communication[0] 
        : s.student_profile_communication;
        
      return {
        ...s,
        program_name: s.programs?.name || '',
        email: comm?.college_email || comm?.personal_email || '',
        phone: comm?.phone_number || ''
      };
    });

    return res.status(200).json({ 
      students: result,
      total: count || 0,
      page,
      limit
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

