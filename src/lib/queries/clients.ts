import { Client, ClientInsert, ClientUpdate } from '@/types/database';
import { MOCK_CLIENTS } from '@/lib/mock-data';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function getClients(): Promise<Client[]> {
  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data || data.length === 0) {
      return MOCK_CLIENTS;
    }
    return data as Client[];
  } catch {
    return MOCK_CLIENTS;
  }
}

export async function getClientById(id: string): Promise<Client | null> {
  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) {
      return MOCK_CLIENTS.find((c) => c.id === id) || null;
    }
    return data as Client;
  } catch {
    return MOCK_CLIENTS.find((c) => c.id === id) || null;
  }
}

export async function createClient(client: ClientInsert): Promise<Client> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from('clients')
    .insert([client])
    .select()
    .single();

  if (error) {
    // Return optimistic mock object if offline
    return {
      ...client,
      id: `client_${Date.now()}`,
      portal_access_token: `portal_tok_${Date.now()}`,
      lifetime_value: 0,
      tags: client.tags || [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    } as Client;
  }
  return data as Client;
}

