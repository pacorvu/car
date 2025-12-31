import { getSupabaseClient } from './database/supabase.js';

const check = async () => {
  const supabase = getSupabaseClient();
  const potentialColumns = [
    'usn', 
    'father_name', 'mother_name', 
    'father_occupation', 'mother_occupation', 
    'father_email', 'mother_email',
    'father_phone', 'mother_phone', 
    'guardian_name', 'guardian_phone',
    'parent_address', 'address'
  ];
  
  for (const col of potentialColumns) {
    const { error } = await supabase.from('student_parent_details').select(col).limit(1);
    if (!error) {
        console.log(`✅ Column exists: ${col}`);
    } else {
        console.log(`❌ Column missing: ${col} (${error.message})`);
    }
  }
}
check();
