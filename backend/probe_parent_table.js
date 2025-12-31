import { getSupabaseClient } from './database/supabase.js';

const check = async () => {
  const supabase = getSupabaseClient();
  const usn = '1RVU21BDE024'; // Known valid USN
  
  console.log('Attempting insert to discover columns...');
  const { data, error } = await supabase
    .from('student_parent_details')
    .insert({ usn, parent_type: 'Father', name: 'Test Father' })
    .select();
    
  if (error) {
    console.log('Insert Error:', error.message);
  } else {
    console.log('Insert Success! Columns:', Object.keys(data[0]));
    // Cleanup
    await supabase.from('student_parent_details').delete().eq('usn', usn);
  }
}
check();
