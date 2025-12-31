import { getSupabaseClient } from '../database/supabase.js';

export const requireSudoAdmin = async (req, res, next) => {
  try {
    const email = req.header('x-user-email');
    if (!email) {
      return res.status(401).json({ error: 'Missing x-user-email header' });
    }
    const supabase = getSupabaseClient();
    const { data: userRow, error: userError } = await supabase
      .from('user_login')
      .select('role_id')
      .eq('rvu_email', email)
      .maybeSingle();
    if (userError) {
      return res.status(400).json({ error: userError.message });
    }
    if (!userRow) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    const { data: roleRow, error: roleError } = await supabase
      .from('roles')
      .select('name')
      .eq('id', userRow.role_id)
      .maybeSingle();
    if (roleError) {
      return res.status(400).json({ error: roleError.message });
    }
    if (!roleRow || roleRow.name !== 'sudo_admin') {
      return res.status(403).json({ error: 'Sudo admin required' });
    }
    return next();
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
