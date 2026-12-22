import { ProposalAndContract } from '@/types/database';
import { MOCK_PROPOSALS } from '@/lib/mock-data';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function getProposals(): Promise<ProposalAndContract[]> {
  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from('proposals_and_contracts')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data || data.length === 0) {
      return MOCK_PROPOSALS;
    }
    return data as ProposalAndContract[];
  } catch {
    return MOCK_PROPOSALS;
  }
}

export async function getProposalById(id: string): Promise<ProposalAndContract | null> {
  const all = await getProposals();
  return all.find((p) => p.id === id) || null;
}

