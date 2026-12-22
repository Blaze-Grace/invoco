import { Expense } from '@/types/database';
import { MOCK_EXPENSES } from '@/lib/mock-data';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function getExpenses(): Promise<Expense[]> {
  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from('expenses')
      .select('*')
      .order('incurred_date', { ascending: false });

    if (error || !data || data.length === 0) {
      return MOCK_EXPENSES;
    }
    return data as Expense[];
  } catch {
    return MOCK_EXPENSES;
  }
}

