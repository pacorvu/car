import { getSupabaseClient } from './database/supabase.js';

const check = async () => {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('student_parent_details')
    .select('*')
    .limit(1);

  if (error) {
    console.log('Error:', error.message);
  } else {
    console.log('Columns:', Object.keys(data[0] || {}));
  }
}
check();
