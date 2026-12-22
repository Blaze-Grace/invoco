import { Project, ProjectWithDeliverables, ProjectDeliverable } from '@/types/database';
import { MOCK_PROJECTS, MOCK_DELIVERABLES, MOCK_CLIENTS } from '@/lib/mock-data';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function getProjects(): Promise<ProjectWithDeliverables[]> {
  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from('projects')
      .select('*, deliverables:project_deliverables(*), client:clients(id, company_name, contact_name)')
      .order('created_at', { ascending: false });

    if (error || !data || data.length === 0) {
      return MOCK_PROJECTS.map((p) => ({
        ...p,
        deliverables: MOCK_DELIVERABLES.filter((d) => d.project_id === p.id),
        client: MOCK_CLIENTS.find((c) => c.id === p.client_id) || {
          id: p.client_id,
          company_name: 'Client',
          contact_name: 'Lead',
        },
      }));
    }
    return data as unknown as ProjectWithDeliverables[];
  } catch {
    return MOCK_PROJECTS.map((p) => ({
      ...p,
      deliverables: MOCK_DELIVERABLES.filter((d) => d.project_id === p.id),
      client: MOCK_CLIENTS.find((c) => c.id === p.client_id) || {
        id: p.client_id,
        company_name: 'Client',
        contact_name: 'Lead',
      },
    }));
  }
}

export async function getProjectById(id: string): Promise<ProjectWithDeliverables | null> {
  const all = await getProjects();
  return all.find((p) => p.id === id) || null;
}

