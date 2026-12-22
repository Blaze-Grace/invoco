'use server';

import { revalidatePath } from 'next/cache';
import { requireWorkspaceContext } from '@/lib/workspace-context';
import { isSupabaseConfigured } from '@/lib/supabase/admin';
import { documentUploadMetaSchema } from '@/lib/validation/portal';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'text/plain',
  'application/zip',
  'application/x-zip-compressed',
]);

const ALLOWED_EXTENSIONS = new Set(['pdf', 'png', 'jpg', 'jpeg', 'webp', 'txt', 'zip']);

export async function uploadDocumentAction(formData: FormData) {
  try {
    const file = formData.get('file') as File | null;
    if (!file || file.size === 0) {
      return { ok: false, error: 'A valid file is required.' };
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return { ok: false, error: 'File exceeds the 10 MB upload limit.' };
    }

    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!ALLOWED_EXTENSIONS.has(ext) || (file.type && !ALLOWED_MIME_TYPES.has(file.type))) {
      return { ok: false, error: 'Unsupported file type. Allowed: PDF, PNG, JPG, WEBP, TXT, ZIP.' };
    }

    const meta = documentUploadMetaSchema.parse({
      title: formData.get('title') || file.name,
      project_id: formData.get('project_id') || null,
      client_id: formData.get('client_id') || null,
      invoice_id: formData.get('invoice_id') || null,
      category: formData.get('category') || 'other',
      visible_in_portal: formData.get('visible_in_portal') === 'true',
    });

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');

    if (!isSupabaseConfigured()) {
      return {
        ok: true,
        id: `demo-doc-${Date.now()}`,
        demoDoc: {
          id: `demo-doc-${Date.now()}`,
          project_id: meta.project_id || null,
          client_id: meta.client_id || null,
          invoice_id: meta.invoice_id || null,
          title: meta.title,
          file_name: safeName,
          storage_path: `demo/${safeName}`,
          mime_type: file.type || 'application/octet-stream',
          size_bytes: file.size,
          category: meta.category,
          uploaded_by: 'owner',
          visible_in_portal: meta.visible_in_portal,
          created_at: new Date().toISOString(),
        },
      };
    }

    const { workspace, supabase } = await requireWorkspaceContext();
    const storagePath = `${workspace.id}/${Date.now()}_${safeName}`;
    const arrayBuffer = await file.arrayBuffer();

    const { error: uploadErr } = await supabase.storage
      .from('invoco-documents')
      .upload(storagePath, Buffer.from(arrayBuffer), {
        contentType: file.type || 'application/octet-stream',
        upsert: false,
      });

    if (uploadErr) {
      return { ok: false, error: `Storage upload failed: ${uploadErr.message}` };
    }

    const { data, error: dbErr } = await supabase
      .from('documents')
      .insert({
        workspace_id: workspace.id,
        project_id: meta.project_id || null,
        client_id: meta.client_id || null,
        invoice_id: meta.invoice_id || null,
        title: meta.title,
        file_name: safeName,
        storage_path: storagePath,
        mime_type: file.type || 'application/octet-stream',
        size_bytes: file.size,
        category: meta.category,
        uploaded_by: 'owner',
        visible_in_portal: meta.visible_in_portal,
      })
      .select('id')
      .single();

    if (dbErr) return { ok: false, error: dbErr.message };

    revalidatePath('/documents');
    if (meta.project_id) revalidatePath(`/projects/${meta.project_id}`);
    return { ok: true, id: data.id };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to upload document' };
  }
}

export async function toggleDocumentPortalVisibilityAction(documentId: string, visible: boolean) {
  try {
    if (!isSupabaseConfigured()) {
      return { ok: true };
    }

    const { workspace, supabase } = await requireWorkspaceContext();
    const { error } = await supabase
      .from('documents')
      .update({ visible_in_portal: visible })
      .eq('id', documentId)
      .eq('workspace_id', workspace.id);

    if (error) return { ok: false, error: error.message };
    revalidatePath('/documents');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to update visibility' };
  }
}

export async function deleteDocumentAction(documentId: string) {
  try {
    if (!isSupabaseConfigured()) {
      return { ok: true };
    }

    const { workspace, supabase } = await requireWorkspaceContext();
    const { data: doc } = await supabase
      .from('documents')
      .select('id, storage_path, project_id')
      .eq('id', documentId)
      .eq('workspace_id', workspace.id)
      .single();

    if (!doc) return { ok: false, error: 'Document not found' };

    if (doc.storage_path) {
      await supabase.storage.from('invoco-documents').remove([doc.storage_path]);
    }

    const { error } = await supabase
      .from('documents')
      .delete()
      .eq('id', documentId)
      .eq('workspace_id', workspace.id);

    if (error) return { ok: false, error: error.message };

    revalidatePath('/documents');
    if (doc.project_id) revalidatePath(`/projects/${doc.project_id}`);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to delete document' };
  }
}
