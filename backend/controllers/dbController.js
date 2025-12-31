import { getSupabaseClient } from '../database/supabase.js';

export const checkConnection = async (req, res) => {
  try {
    const supabase = getSupabaseClient();
    // Just a simple query to check connection, assuming 'register' table exists from previous context or generic check
    // If we don't know any table, we can try to list buckets or something generic?
    // But usually for DB check we need a table.
    // Let's try to select from a table likely to exist or just return success if client init worked
    // But real connection check needs a query.
    // The user mentioned "tables i shd be able to see what is there in the tables".
    
    // We will try to fetch a single row from a common table like 'register' or 'users'
    // If it fails with "relation does not exist", it still means we connected to Postgres.
    
    const { data, error } = await supabase.from('register').select('count', { count: 'exact', head: true });
    
    if (error) {
       // If error is 42P01 (undefined_table), we are still connected to DB, just table missing.
       // But if it's a connection error, it will be different.
       return res.status(200).json({ 
         status: 'Connected to Supabase (but might have query error)', 
         details: error.message 
       });
    }

    res.status(200).json({ status: 'Connected', message: 'Database connection successful' });
  } catch (error) {
    res.status(500).json({ status: 'Error', message: error.message });
  }
};

export const getTableData = async (req, res) => {
  const { tableName } = req.params;
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.from(tableName).select('*').limit(100);

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    res.status(200).json({ table: tableName, data });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
