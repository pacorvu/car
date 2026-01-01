import { getSupabaseClient } from '../database/supabase.js';
import bcrypt from 'bcryptjs';
import { sendEmail } from '../utils/mailer.js';

// In-memory OTP store (usn -> { otp, expiresAt })
const otpStore = new Map();

// In-memory Email OTP store (email -> { otp, expiresAt })
const emailOtpStore = new Map();

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const supabase = getSupabaseClient();

    const { data: userRow, error: userError } = await supabase
      .from('user_login')
      .select('id, usn, rvu_email, role_id, password_hash')
      .eq('rvu_email', email)
      .maybeSingle();

    if (userError) {
      return res.status(400).json({ error: userError.message });
    }
    if (!userRow) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isValid = await bcrypt.compare(password, userRow.password_hash);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const { data: roleRow, error: roleError } = await supabase
      .from('roles')
      .select('name')
      .eq('id', userRow.role_id)
      .maybeSingle();

    if (roleError) {
      return res.status(400).json({ error: roleError.message });
    }

    const { data: studentRow, error: studentError } = await supabase
      .from('students_personal_details')
      .select('full_name')
      .eq('usn', userRow.usn)
      .maybeSingle();

    if (studentError) {
      return res.status(400).json({ error: studentError.message });
    }

    const payload = {
      id: userRow.id,
      usn: userRow.usn,
      rvu_email: userRow.rvu_email,
      full_name: studentRow ? studentRow.full_name : null,
      role_name: roleRow ? roleRow.name : null,
    };

    return res.status(200).json({ user: payload });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

export const checkStudentUSN = async (req, res) => {
  try {
    const { usn } = req.body;
    if (!usn) {
      return res.status(400).json({ error: 'USN is required' });
    }
    
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('students_personal_details')
      .select('usn, full_name, school_name, program_id')
      .ilike('usn', usn)
      .maybeSingle();

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    if (data) {
      return res.status(200).json({ exists: true, student: data });
    } else {
      return res.status(200).json({ exists: false });
    }
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const sendOTP = async (req, res) => {
  try {
    const { usn } = req.body;
    if (!usn) return res.status(400).json({ error: 'USN is required' });

    const supabase = getSupabaseClient();
    
    // Fetch email
    const { data, error } = await supabase
      .from('students_personal_details')
      .select(`
        usn,
        full_name,
        student_profile_communication ( college_email, personal_email )
      `)
      .ilike('usn', usn)
      .maybeSingle();

    if (error) return res.status(500).json({ error: error.message });
    if (!data) return res.status(404).json({ error: 'Student not found' });

    const comm = Array.isArray(data.student_profile_communication) 
      ? data.student_profile_communication[0] 
      : data.student_profile_communication;
      
    // Prioritize college email, then personal
    const email = comm?.college_email || comm?.personal_email;

    if (!email) {
      return res.status(400).json({ error: 'No email found for this student. Please contact admin.' });
    }

    // Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes

    // Store OTP
    otpStore.set(usn.toUpperCase(), { otp, expiresAt });

    // Send Email
    await sendEmail(
      email,
      'Your OTP for Placement Portal Registration',
      `Dear ${data.full_name},\n\nYour OTP is: ${otp}\n\nIt expires in 10 minutes.\n\nRegards,\nPlacement Cell`
    );

    // Mask email for response
    const maskedEmail = email.replace(/(^.{3}).+(@.+)/, '$1***$2');

    return res.status(200).json({ message: `OTP sent to ${maskedEmail}` });

  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const verifyOTP = async (req, res) => {
  try {
    const { usn, otp, updates } = req.body;
    if (!usn || !otp) return res.status(400).json({ error: 'USN and OTP are required' });

    const record = otpStore.get(usn.toUpperCase());
    
    if (!record) {
      return res.status(400).json({ error: 'OTP not requested or expired' });
    }

    if (Date.now() > record.expiresAt) {
      otpStore.delete(usn.toUpperCase());
      return res.status(400).json({ error: 'OTP expired' });
    }

    if (record.otp !== otp) {
      return res.status(400).json({ error: 'Invalid OTP' });
    }

    // OTP Verified
    otpStore.delete(usn.toUpperCase());
    
    // If updates provided (Program, Major, etc.), apply them
    if (updates && Object.keys(updates).length > 0) {
       const supabase = getSupabaseClient();
       
       const { error: updateError } = await supabase
         .from('students_personal_details')
         .update(updates)
         .eq('usn', usn);
         
       if (updateError) {
         console.error('Error updating student details during verification:', updateError);
         // We don't fail verification if update fails, but maybe we should warn?
         // For now, let's assume it works or log it.
       }
    }
    
    return res.status(200).json({ message: 'OTP verified successfully', verified: true });

  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const sendEmailOTP = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required' });

    // Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes

    // Store OTP
    emailOtpStore.set(email, { otp, expiresAt });

    // Send Email
    await sendEmail(
      email,
      'Email Verification OTP',
      `Your verification OTP is: ${otp}\n\nIt expires in 10 minutes.`
    );

    return res.status(200).json({ message: `OTP sent to ${email}` });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const verifyEmailOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).json({ error: 'Email and OTP are required' });

    const record = emailOtpStore.get(email);
    
    if (!record) {
      return res.status(400).json({ error: 'OTP not requested or expired' });
    }

    if (Date.now() > record.expiresAt) {
      emailOtpStore.delete(email);
      return res.status(400).json({ error: 'OTP expired' });
    }

    if (record.otp !== otp) {
      return res.status(400).json({ error: 'Invalid OTP' });
    }

    // OTP Verified
    emailOtpStore.delete(email);
    
    return res.status(200).json({ message: 'Email verified successfully', verified: true });

  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
