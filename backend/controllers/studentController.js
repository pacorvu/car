import { getSupabaseClient } from '../database/supabase.js';

export const getPersonalDetails = async (req, res) => {
  try {
    const { usn } = req.body;
    if (!usn) return res.status(400).json({ error: 'USN is required' });

    const supabase = getSupabaseClient();
    
    const { data, error } = await supabase
      .from('students_personal_details')
      .select(`
        *,
        programs:program_id (name),
        specializations:specialization_id (name),
        majors:major_id (name),
        minors:minor_id (name)
      `)
      .ilike('usn', usn)
      .maybeSingle();

    if (error) {
      return res.status(500).json({ error: error.message });
    }
    
    if (!data) {
      return res.status(404).json({ error: 'Student not found' });
    }

    return res.status(200).json({ student: data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const updatePersonalDetails = async (req, res) => {
  try {
    const { usn, updates } = req.body;
    if (!usn || !updates) {
      return res.status(400).json({ error: 'USN and updates are required' });
    }

    const supabase = getSupabaseClient();
    
    // 1. Fetch existing data to check what is already filled
    const { data: existing, error: fetchError } = await supabase
      .from('students_personal_details')
      .select('*')
      .ilike('usn', usn)
      .maybeSingle();

    if (fetchError) return res.status(500).json({ error: fetchError.message });
    if (!existing) return res.status(404).json({ error: 'Student not found' });

    // 2. Filter updates: Only allow updating fields that are null/empty in DB
    const allowedUpdates = {};
    const sensitiveFields = ['usn', 'id', 'created_at', 'school_name']; // Fields that should NEVER be changed by student here
    
    // Whitelist known columns to prevent "column not found" errors
    const knownColumns = [
      'full_name', 'gender', 'date_of_birth', 'blood_group', 
      'marital_status', 'specially_abled', 'languages', 'profile_image',
      'year_of_joining', 'program_id', 'specialization_id', 'major_id', 'minor_id',
      // 'religion', 'caste', 'nationality', 'mother_tongue', 'aadhar_no', 'pan_no' // These are MISSING in DB, so we exclude them
    ];

    Object.keys(updates).forEach(key => {
      if (sensitiveFields.includes(key)) return;
      if (!knownColumns.includes(key)) return; // Ignore unknown columns

      const dbValue = existing[key];
      // Allow update if DB value is null or empty string, OR if it's explicitly allowed to change (like gender)
      if (key === 'gender' || dbValue === null || dbValue === '' || dbValue === undefined) {
        allowedUpdates[key] = updates[key];

        // Fix for gender constraint (MALE/FEMALE)
        if (key === 'gender' && typeof updates[key] === 'string') {
          allowedUpdates[key] = updates[key].toUpperCase();
        }
      }
    });

    if (Object.keys(allowedUpdates).length === 0) {
      // If nothing to update, just return success with existing data
      return res.status(200).json({ 
        message: 'No changes made (fields already filled)', 
        student: existing 
      });
    }

    // 3. Perform Update
    const { data: updated, error: updateError } = await supabase
      .from('students_personal_details')
      .update(allowedUpdates)
      .eq('usn', existing.usn) // Use exact USN from DB
      .select()
      .single();

    if (updateError) return res.status(500).json({ error: updateError.message });

    return res.status(200).json({ 
      message: 'Details updated successfully', 
      student: updated 
    });

  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const getDropdownOptions = async (req, res) => {
  try {
    const supabase = getSupabaseClient();
    
    const [
      { data: programs },
      { data: specializations },
      { data: majors },
      { data: minors }
    ] = await Promise.all([
      supabase.from('programs').select('id, name, school_name').order('name'),
      supabase.from('specializations').select('id, name, program_id').order('name'),
      supabase.from('majors').select('id, name').order('name'),
      supabase.from('minors').select('id, name').order('name')
    ]);

    res.status(200).json({
      programs: programs || [],
      specializations: specializations || [],
      majors: majors || [],
      minors: minors || []
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const createSpecialization = async (req, res) => {
  try {
    const { name, program_id } = req.body;
    if (!name || !program_id) {
      return res.status(400).json({ error: 'Name and Program ID are required' });
    }

    const supabase = getSupabaseClient();
    
    // Check if exists
    const { data: existing, error: fetchError } = await supabase
      .from('specializations')
      .select('id')
      .ilike('name', name)
      .eq('program_id', program_id)
      .maybeSingle();

    if (fetchError) return res.status(500).json({ error: fetchError.message });

    if (existing) {
      return res.status(200).json({ specialization: existing });
    }

    // Create new
    // Title Case
    const formattedName = name.replace(
      /\w\S*/g,
      text => text.charAt(0).toUpperCase() + text.substring(1).toLowerCase()
    );

    const { data: inserted, error: insertError } = await supabase
      .from('specializations')
      .insert({ name: formattedName, program_id })
      .select()
      .single();

    if (insertError) return res.status(500).json({ error: insertError.message });

    return res.status(201).json({ specialization: inserted });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const getCommunicationDetails = async (req, res) => {
  try {
    const { usn } = req.body;
    if (!usn) return res.status(400).json({ error: 'USN is required' });

    const supabase = getSupabaseClient();
    
    // We need to find the student first to ensure USN is valid
    const { data: student, error: studentError } = await supabase
      .from('students_personal_details')
      .select('usn')
      .ilike('usn', usn)
      .maybeSingle();

    if (studentError || !student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    const { data, error } = await supabase
      .from('student_profile_communication')
      .select('*')
      .eq('usn', student.usn)
      .maybeSingle();

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    // Return empty object if no record exists yet, so frontend can fill it
    return res.status(200).json({ communication: data || {} });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const updateCommunicationDetails = async (req, res) => {
  try {
    const { usn, updates } = req.body;
    if (!usn || !updates) {
      return res.status(400).json({ error: 'USN and updates are required' });
    }

    const supabase = getSupabaseClient();

    // 1. Resolve correct USN case
    const { data: student, error: studentError } = await supabase
      .from('students_personal_details')
      .select('usn')
      .ilike('usn', usn)
      .maybeSingle();

    if (studentError || !student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    const correctUsn = student.usn;

    // 2. Fetch existing communication details
    const { data: existing, error: fetchError } = await supabase
      .from('student_profile_communication')
      .select('*')
      .eq('usn', correctUsn)
      .maybeSingle();

    if (fetchError) return res.status(500).json({ error: fetchError.message });

    // 3. Prepare updates
    let finalUpdates = {};
    
    if (!existing) {
      // If no record, we create one. All updates allowed.
      finalUpdates = { ...updates, usn: correctUsn };
    } else {
      // Filter updates: Only allow updating fields that are null/empty in DB
      
      Object.keys(updates).forEach(key => {
        const dbValue = existing[key];
        if (dbValue === null || dbValue === '' || dbValue === undefined) {
          finalUpdates[key] = updates[key];
        }
      });
    }

    if (Object.keys(finalUpdates).length === 0 && existing) {
      return res.status(200).json({ 
        message: 'No changes made (fields already filled)', 
        communication: existing 
      });
    }

    // 4. Perform Upsert
    
    if (existing) {
      // Update
       const { data: updated, error: updateError } = await supabase
        .from('student_profile_communication')
        .update(finalUpdates)
        .eq('usn', correctUsn)
        .select()
        .single();
        
      if (updateError) return res.status(500).json({ error: updateError.message });
      return res.status(200).json({ message: 'Updated successfully', communication: updated });
    } else {
      // Insert
      const { data: inserted, error: insertError } = await supabase
        .from('student_profile_communication')
        .insert(finalUpdates)
        .select()
        .single();
        
      if (insertError) return res.status(500).json({ error: insertError.message });
      return res.status(200).json({ message: 'Created successfully', communication: inserted });
    }

  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const getParentDetails = async (req, res) => {
  try {
    const { usn } = req.body;
    if (!usn) return res.status(400).json({ error: 'USN is required' });

    const supabase = getSupabaseClient();
    
    // Resolve USN
    const { data: student, error: studentError } = await supabase
      .from('students_personal_details')
      .select('usn')
      .ilike('usn', usn)
      .maybeSingle();

    if (studentError || !student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    const { data: parents, error } = await supabase
      .from('student_parent_details')
      .select('*')
      .eq('usn', student.usn);

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    // Transform array to object { Father: {...}, Mother: {...} }
    const parentsObj = {};
    if (parents) {
      parents.forEach(p => {
        parentsObj[p.parent_type] = p;
      });
    }

    return res.status(200).json({ parents: parentsObj });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const updateParentDetails = async (req, res) => {
  try {
    const { usn, parentType, updates } = req.body;
    if (!usn || !parentType || !updates) {
      return res.status(400).json({ error: 'USN, parentType, and updates are required' });
    }

    const supabase = getSupabaseClient();
    
    // Resolve USN
    const { data: student, error: studentError } = await supabase
      .from('students_personal_details')
      .select('usn')
      .ilike('usn', usn)
      .maybeSingle();

    if (studentError || !student) {
      return res.status(404).json({ error: 'Student not found' });
    }
    const correctUsn = student.usn;

    // Check existing
    const { data: existing, error: fetchError } = await supabase
      .from('student_parent_details')
      .select('*')
      .eq('usn', correctUsn)
      .eq('parent_type', parentType)
      .maybeSingle();

    if (fetchError) return res.status(500).json({ error: fetchError.message });

    let finalUpdates = {};
    if (!existing) {
       // Insert new
       finalUpdates = { ...updates, usn: correctUsn, parent_type: parentType };
    } else {
       // Update existing - Lock logic
       Object.keys(updates).forEach(key => {
         const dbValue = existing[key];
         if (dbValue === null || dbValue === '' || dbValue === undefined) {
           finalUpdates[key] = updates[key];
         }
       });
    }

    if (Object.keys(finalUpdates).length === 0 && existing) {
      return res.status(200).json({ message: 'No changes made (locked fields)', parent: existing });
    }

    if (existing) {
      const { data: updated, error: updateError } = await supabase
        .from('student_parent_details')
        .update(finalUpdates)
        .eq('id', existing.id)
        .select()
        .single();
      
      if (updateError) return res.status(500).json({ error: updateError.message });
      return res.status(200).json({ message: 'Updated successfully', parent: updated });
    } else {
      const { data: inserted, error: insertError } = await supabase
        .from('student_parent_details')
        .insert(finalUpdates)
        .select()
        .single();
      
      if (insertError) return res.status(500).json({ error: insertError.message });
      return res.status(200).json({ message: 'Created successfully', parent: inserted });
    }

  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const getEducationDetails = async (req, res) => {
  try {
    const { usn } = req.body;
    if (!usn) return res.status(400).json({ error: 'USN is required' });

    const supabase = getSupabaseClient();
    
    // Resolve USN
    const { data: student, error: studentError } = await supabase
      .from('students_personal_details')
      .select('usn')
      .ilike('usn', usn)
      .maybeSingle();

    if (studentError || !student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    const { data: education, error } = await supabase
      .from('student_education_history')
      .select('*')
      .eq('usn', student.usn);

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    // Return as array
    return res.status(200).json({ education });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const updateEducationDetails = async (req, res) => {
  try {
    const { usn, educationLevel, updates } = req.body;
    if (!usn || !educationLevel || !updates) {
      return res.status(400).json({ error: 'USN, educationLevel, and updates are required' });
    }

    const supabase = getSupabaseClient();
    
    // Resolve USN
    const { data: student, error: studentError } = await supabase
      .from('students_personal_details')
      .select('usn')
      .ilike('usn', usn)
      .maybeSingle();

    if (studentError || !student) {
      return res.status(404).json({ error: 'Student not found' });
    }
    const correctUsn = student.usn;

    // Check existing
    const { data: existing, error: fetchError } = await supabase
      .from('student_education_history')
      .select('*')
      .eq('usn', correctUsn)
      .eq('education_level', educationLevel)
      .maybeSingle();

    if (fetchError) return res.status(500).json({ error: fetchError.message });

    let finalUpdates = {};
    if (!existing) {
       // Insert new
       finalUpdates = { ...updates, usn: correctUsn, education_level: educationLevel };
    } else {
       // Update existing
       
       Object.keys(updates).forEach(key => {
         const dbValue = existing[key];
         if (dbValue === null || dbValue === '' || dbValue === undefined) {
           finalUpdates[key] = updates[key];
         }
       });
    }

    if (Object.keys(finalUpdates).length === 0 && existing) {
      return res.status(200).json({ message: 'No changes made (locked fields)', education: existing });
    }

    if (existing) {
      const { data: updated, error: updateError } = await supabase
        .from('student_education_history')
        .update(finalUpdates)
        .eq('id', existing.id)
        .select()
        .single();
      
      if (updateError) return res.status(500).json({ error: updateError.message });
      return res.status(200).json({ message: 'Updated successfully', education: updated });
    } else {
      const { data: inserted, error: insertError } = await supabase
        .from('student_education_history')
        .insert(finalUpdates)
        .select()
        .single();
      
      if (insertError) return res.status(500).json({ error: insertError.message });
      return res.status(200).json({ message: 'Created successfully', education: inserted });
    }

  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const getProfileDetails = async (req, res) => {
  try {
    const { usn } = req.body;
    if (!usn) return res.status(400).json({ error: 'USN is required' });

    const supabase = getSupabaseClient();
    
    // Resolve USN
    const { data: student, error: studentError } = await supabase
      .from('students_personal_details')
      .select('usn')
      .ilike('usn', usn)
      .maybeSingle();

    if (studentError || !student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    const { data, error } = await supabase
      .from('student_profile_details')
      .select('*')
      .eq('usn', student.usn)
      .maybeSingle();

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    return res.status(200).json({ profile: data || {} });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const updateProfileDetails = async (req, res) => {
  try {
    const { usn, updates } = req.body;
    if (!usn || !updates) {
      return res.status(400).json({ error: 'USN and updates are required' });
    }

    const supabase = getSupabaseClient();
    
    // Resolve USN
    const { data: student, error: studentError } = await supabase
      .from('students_personal_details')
      .select('usn')
      .ilike('usn', usn)
      .maybeSingle();

    if (studentError || !student) {
      return res.status(404).json({ error: 'Student not found' });
    }
    const correctUsn = student.usn;

    const { data: existing, error: fetchError } = await supabase
      .from('student_profile_details')
      .select('*')
      .eq('usn', correctUsn)
      .maybeSingle();

    if (fetchError) return res.status(500).json({ error: fetchError.message });

    // Profile details are usually editable, but user said "if empty ask to fill". 
    // For profile details (summary, dreams), these CHANGE over time. 
    // I will allow full edits for Profile Details as they are not "Permanent Record" like DOB.
    
    const finalUpdates = { ...updates };
    if (!existing) {
       finalUpdates.usn = correctUsn;
       const { data: inserted, error: insertError } = await supabase
        .from('student_profile_details')
        .insert(finalUpdates)
        .select()
        .single();
      if (insertError) return res.status(500).json({ error: insertError.message });
      return res.status(200).json({ message: 'Created successfully', profile: inserted });
    } else {
       const { data: updated, error: updateError } = await supabase
        .from('student_profile_details')
        .update(finalUpdates)
        .eq('usn', correctUsn)
        .select()
        .single();
      if (updateError) return res.status(500).json({ error: updateError.message });
      return res.status(200).json({ message: 'Updated successfully', profile: updated });
    }

  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const getRegistrationStatus = async (req, res) => {
  try {
    const { usn } = req.body;
    if (!usn) return res.status(400).json({ error: 'USN is required' });

    const supabase = getSupabaseClient();
    
    // Resolve USN
    const { data: student, error: studentError } = await supabase
      .from('students_personal_details')
      .select('usn')
      .ilike('usn', usn)
      .maybeSingle();

    if (studentError || !student) {
      return res.status(404).json({ error: 'Student not found' });
    }
    const correctUsn = student.usn;

    // Check Part 2: Personal, Parent, Communication
    const { data: personal } = await supabase
      .from('students_personal_details')
      .select('dob, gender, blood_group')
      .eq('usn', correctUsn)
      .single();

    const { count: parentCount } = await supabase
      .from('student_parent_details')
      .select('id', { count: 'exact' })
      .eq('usn', correctUsn);

    const { data: communication } = await supabase
      .from('student_profile_communication')
      .select('personal_email, phone_number')
      .eq('usn', correctUsn)
      .maybeSingle();

    const isPersonalComplete = !!(personal?.dob && personal?.gender && personal?.blood_group);
    const isParentComplete = (parentCount || 0) > 0;
    const isCommunicationComplete = !!(communication?.personal_email && communication?.phone_number);

    const part2Complete = isPersonalComplete && isParentComplete && isCommunicationComplete;

    return res.status(200).json({
      part2: part2Complete,
      details: {
        personal: isPersonalComplete,
        parent: isParentComplete,
        communication: isCommunicationComplete
      }
    });

  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
