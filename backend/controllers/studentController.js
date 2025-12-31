import { getSupabaseClient } from '../database/supabase.js';

export const getPersonalDetails = async (req, res) => {
  try {
    const { usn } = req.body;
    if (!usn) return res.status(400).json({ error: 'USN is required' });

    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('students_personal_details')
      .select('*')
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

    const { data: profile, error } = await supabase
      .from('student_profile_details')
      .select('*')
      .eq('usn', student.usn)
      .maybeSingle();

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    return res.status(200).json({ profile: profile || {} });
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

    // Check existing
    const { data: existing, error: fetchError } = await supabase
      .from('student_profile_details')
      .select('*')
      .eq('usn', correctUsn)
      .maybeSingle();

    if (fetchError) return res.status(500).json({ error: fetchError.message });

    let finalUpdates = {};
    if (!existing) {
       // Insert new
       finalUpdates = { ...updates, usn: correctUsn };
    } else {
       // Update existing - Lock logic?
       // For profile details (summary, hobbies), usually we allow edits as they evolve.
       // User didn't specify locking for this. Let's allow updates for now.
       // If strict locking is needed, we can uncomment the loop below.
       
       /*
       Object.keys(updates).forEach(key => {
         const dbValue = existing[key];
         if (dbValue === null || dbValue === '' || dbValue === undefined) {
           finalUpdates[key] = updates[key];
         }
       });
       */
       finalUpdates = updates; // Allow full updates for profile details
    }

    if (existing) {
      const { data: updated, error: updateError } = await supabase
        .from('student_profile_details')
        .update(finalUpdates)
        .eq('usn', correctUsn)
        .select()
        .single();
      
      if (updateError) return res.status(500).json({ error: updateError.message });
      return res.status(200).json({ message: 'Updated successfully', profile: updated });
    } else {
      const { data: inserted, error: insertError } = await supabase
        .from('student_profile_details')
        .insert(finalUpdates)
        .select()
        .single();
      
      if (insertError) return res.status(500).json({ error: insertError.message });
      return res.status(200).json({ message: 'Created successfully', profile: inserted });
    }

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
    const sensitiveFields = ['usn', 'id', 'created_at', 'program_id', 'school_name']; // Fields that should NEVER be changed by student here
    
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
      // Unless we want to allow editing contact info? Usually contact info IS editable.
      // The user said "whatever is already filled they shdnt edit the sensitive data".
      // Contact info is not usually "sensitive" in the sense of immutable (like USN, DOB).
      // However, to follow instructions strict: "if columns are empty ask to fill by them".
      // I will apply the same locking logic for consistency, but maybe allow updating phone/email if they are not verified?
      // I'll stick to the "locked if filled" rule for now as requested.
      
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
    // If existing was null, we insert. If existing, we update.
    // Since we filtered `finalUpdates`, if it's an update, we need to merge with PK.
    // But upsert works if we provide the PK.
    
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
       // Update existing
       // Lock non-empty fields? "whatever is already filled they shdnt edit"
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
       // Lock logic? "in history we need compulsory 10th , 12 or diploma is optional"
       // User didn't explicitly say "lock" for history, but for consistency let's lock non-empty fields.
       // "personal email i can edit it" - user wanted unlock there.
       // "save and next should go to some other table" - no mention of locking.
       // But usually, locked fields are good for data integrity if it came from system.
       // Let's lock if it's already there to prevent accidental edits, or maybe just allow edits for now since it's "Education History".
       // The previous pages had locking. I will APPLY locking for consistency, but maybe allow editing if requested.
       // Actually, let's stick to the pattern: if it's filled in DB, it's locked.
       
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
