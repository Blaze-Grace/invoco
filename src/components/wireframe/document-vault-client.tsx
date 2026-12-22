'use client';

import React, { useState, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  UploadCloud,
  FileText,
  Eye,
  EyeOff,
  LayoutGrid,
  List,
  Download,
  FileArchive,
  Search,
  Trash2,
  HardDrive,
  FolderOpen,
} from 'lucide-react';
import {
  uploadDocumentAction,
  toggleDocumentPortalVisibilityAction,
  deleteDocumentAction,
} from '@/actions/documents';
import { GlassCard } from '@/components/ui/glass-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { DataTable, DataTableHead, DataTableBody, DataTableRow } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useToast } from '@/components/ui/toast';

function formatBytes(bytes: number) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileTypeBadge(fileName: string) {
  const ext = (fileName.split('.').pop() || '').toLowerCase();
  if (ext === 'pdf') return { label: 'PDF', cls: 'bg-rose-50 text-rose-700 border-rose-200' };
  if (['png', 'jpg', 'jpeg', 'webp'].includes(ext))
    return { label: 'IMG', cls: 'bg-blue-50 text-blue-700 border-blue-200' };
  if (ext === 'zip') return { label: 'ZIP', cls: 'bg-amber-50 text-amber-700 border-amber-200' };
  return { label: ext.toUpperCase() || 'FILE', cls: 'bg-slate-100 text-slate-700 border-slate-200' };
}

export function DocumentVaultClient({
  documents: initialDocs,
  clients,
  projects,
}: {
  documents: any[];
  clients: { id: string; company_name: string }[];
  projects: { id: string; name: string }[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [docs, setDocs] = useState<any[]>(initialDocs);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | 'visible' | 'private'>('all');
  const [clientFilter, setClientFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [droppedFileName, setDroppedFileName] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return docs.filter((d) => {
      const client = clients.find((c) => c.id === d.client_id);
      const project = projects.find((p) => p.id === d.project_id);
      const matchesCat = categoryFilter === 'all' || d.category === categoryFilter;
      const matchesVis =
        visibilityFilter === 'all' ||
        (visibilityFilter === 'visible' ? Boolean(d.visible_in_portal) : !d.visible_in_portal);
      const matchesClient = clientFilter === 'all' || d.client_id === clientFilter;
      const matchesSearch =
        !q ||
        (d.title || '').toLowerCase().includes(q) ||
        (d.file_name || '').toLowerCase().includes(q) ||
        (client?.company_name || '').toLowerCase().includes(q) ||
        (project?.name || '').toLowerCase().includes(q);
      return matchesCat && matchesVis && matchesClient && matchesSearch;
    });
  }, [docs, clients, projects, categoryFilter, visibilityFilter, clientFilter, search]);

  const visibleCount = docs.filter((d) => d.visible_in_portal).length;
  const contractsCount = docs.filter((d) => ['contract', 'brief'].includes(d.category)).length;
  const totalBytes = docs.reduce((sum, d) => sum + Number(d.size_bytes || 0), 0);

  async function handleUpload(formData: FormData) {
    setUploading(true);
    const res = await uploadDocumentAction(formData);
    setUploading(false);
    if (!res.ok) {
      toast({ title: 'Upload failed', description: res.error, tone: 'error' });
      return;
    }
    if ('demoDoc' in res && res.demoDoc) {
      setDocs((prev) => [res.demoDoc!, ...prev]);
    } else {
      router.refresh();
    }
    setDroppedFileName(null);
    toast({ title: 'Document uploaded to private vault', tone: 'success' });
  }

  async function togglePortal(id: string, visible: boolean) {
    setDocs((prev) => prev.map((d) => (d.id === id ? { ...d, visible_in_portal: visible } : d)));
    const res = await toggleDocumentPortalVisibilityAction(id, visible);
    if (!res.ok) {
      toast({ title: 'Update failed', description: res.error, tone: 'error' });
      router.refresh();
    } else {
      toast({ title: visible ? 'Visible in client portal' : 'Hidden from portal', tone: 'info' });
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteDocumentAction(deleteTarget.id);
    setDeleting(false);
    if (!res.ok) {
      toast({ title: 'Delete failed', description: res.error, tone: 'error' });
      return;
    }
    setDocs((prev) => prev.filter((d) => d.id !== deleteTarget.id));
    setDeleteTarget(null);
    toast({ title: 'Document deleted from vault', tone: 'success' });
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer?.files?.[0];
    if (file && fileInputRef.current) {
      const dt = new DataTransfer();
      dt.items.add(file);
      fileInputRef.current.files = dt.files;
      setDroppedFileName(file.name);
    }
  }

  return (
    <div className="space-y-6">
      {/* Pastel & Lime KPI Strip */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <GlassCard className="p-4 !bg-[#D8CEFF] !border-[#C7B8FF] flex flex-col justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#111827]/80">
            <span className="w-6 h-6 rounded-lg bg-white/60 flex items-center justify-center">
              <FolderOpen className="w-3.5 h-3.5" />
            </span>
            <span>Total Files</span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#111827]">{docs.length}</p>
        </GlassCard>

        <GlassCard className="p-4 !bg-[#BBD5FF] !border-[#A3C4FF] flex flex-col justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#111827]/80">
            <span className="w-6 h-6 rounded-lg bg-white/60 flex items-center justify-center">
              <Eye className="w-3.5 h-3.5" />
            </span>
            <span>Client Visible</span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#111827]">{visibleCount}</p>
        </GlassCard>

        <GlassCard className="p-4 !bg-[#8CE6B4] !border-[#73DB9F] flex flex-col justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#111827]/80">
            <span className="w-6 h-6 rounded-lg bg-white/60 flex items-center justify-center">
              <FileText className="w-3.5 h-3.5" />
            </span>
            <span>Contracts & Briefs</span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#111827]">{contractsCount}</p>
        </GlassCard>

        <GlassCard className="p-4 !bg-[#169195] !border-[#137C80] text-white flex flex-col justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-white/85">
            <span className="w-6 h-6 rounded-lg bg-white/20 flex items-center justify-center">
              <HardDrive className="w-3.5 h-3.5" />
            </span>
            <span>Vault Storage</span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-white">
            {formatBytes(totalBytes)}
          </p>
        </GlassCard>
      </div>

      {/* Drag-and-drop Upload Dropzone */}
      <GlassCard
        className={`p-5 border-dashed transition-colors ${
          dragActive ? 'border-[#4F46E5] bg-[#EEF2FF]/40' : 'border-[#D1D5DB]'
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
      >
        <form action={handleUpload} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#EEF2FF] border border-[#E0E7FF] flex items-center justify-center text-[#4338CA]">
                <UploadCloud className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#111827]">
                  Upload to Private Vault
                </h2>
                <p className="text-xs text-[#6B7280]">
                  PDF, PNG, JPG, WEBP, TXT, ZIP · Max 10 MB · Drag & drop or choose file
                  {droppedFileName && (
                    <span className="ml-2 font-mono text-[#4F46E5] font-semibold">
                      Selected: {droppedFileName}
                    </span>
                  )}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input name="title" required placeholder="Document Title *" />
            <Select name="category" defaultValue="deliverable">
              <option value="contract">Contract</option>
              <option value="deliverable">Deliverable</option>
              <option value="payment_proof">Payment Proof</option>
              <option value="receipt">Receipt</option>
              <option value="brief">Brief</option>
              <option value="other">Other</option>
            </Select>
            <Input
              ref={fileInputRef}
              name="file"
              type="file"
              required
              onChange={(e) => setDroppedFileName(e.target.files?.[0]?.name || null)}
              className="pt-1.5"
            />
            <Select name="client_id">
              <option value="">Client (optional)</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.company_name}</option>
              ))}
            </Select>
            <Select name="project_id">
              <option value="">Project (optional)</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </Select>
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-xs text-[#4B5563] cursor-pointer">
                <input type="checkbox" name="visible_in_portal" value="true" className="accent-[#4F46E5]" />
                Client Visible
              </label>
              <Button type="submit" size="sm" loading={uploading}>
                Upload File
              </Button>
            </div>
          </div>
        </form>
      </GlassCard>

      {/* Filter & Search Bar */}
      <div className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {['all', 'contract', 'deliverable', 'payment_proof', 'receipt', 'brief', 'other'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium capitalize border transition-colors cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-[#C4F468] text-[#111827] border-[#C4F468] font-semibold'
                    : 'bg-white text-[#4B5563] border-[#E5E7EB] hover:bg-[#F9FAFB]'
                }`}
              >
                {cat.replace('_', ' ')}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={visibilityFilter}
              onChange={(e) => setVisibilityFilter(e.target.value as 'all' | 'visible' | 'private')}
              className="w-36"
            >
              <option value="all">All Visibility</option>
              <option value="visible">Client Visible</option>
              <option value="private">Private Only</option>
            </Select>

            <Select
              value={clientFilter}
              onChange={(e) => setClientFilter(e.target.value)}
              className="w-40"
            >
              <option value="all">All Clients</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.company_name}</option>
              ))}
            </Select>

            <div className="relative w-52">
              <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-2.5" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search files..."
                className="pl-8"
              />
            </div>

            <div className="inline-flex rounded-xl bg-white border border-[#E5E7EB] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-lg cursor-pointer ${
                  viewMode === 'list' ? 'bg-[#C4F468] text-[#111827]' : 'text-[#6B7280]'
                }`}
                aria-label="List view"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg cursor-pointer ${
                  viewMode === 'grid' ? 'bg-[#C4F468] text-[#111827]' : 'text-[#6B7280]'
                }`}
                aria-label="Grid view"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FileArchive}
          title="No documents match your filters"
          description="Upload a contract, deliverable, or receipt above or clear your filters."
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((doc) => {
            const client = clients.find((c) => c.id === doc.client_id);
            const project = projects.find((p) => p.id === doc.project_id);
            const badge = getFileTypeBadge(doc.file_name || '');

            return (
              <GlassCard key={doc.id} variant="interactive" className="p-4 space-y-3 flex flex-col justify-between">
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className={`px-2 py-0.5 rounded-lg border font-mono text-[10px] font-bold ${badge.cls}`}>
                      {badge.label}
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] font-mono text-[10px] text-[#4B5563] uppercase">
                      {doc.category}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#111827] truncate">{doc.title}</p>
                    <p className="text-[11px] font-mono text-[#6B7280] truncate">
                      {doc.file_name} · {formatBytes(Number(doc.size_bytes || 0))}
                    </p>
                  </div>
                  {(client || project) && (
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      {client && (
                        <Link
                          href={`/clients/${client.id}`}
                          className="px-2 py-0.5 rounded-md bg-[#EEF2FF] text-[#4338CA] font-medium truncate max-w-[140px]"
                        >
                          {client.company_name}
                        </Link>
                      )}
                      {project && (
                        <Link
                          href={`/projects/${project.id}`}
                          className="px-2 py-0.5 rounded-md bg-[#F3F4F6] text-[#4B5563] truncate max-w-[140px]"
                        >
                          {project.name}
                        </Link>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2.5 border-t border-[#EFEFED] text-xs">
                  <button
                    type="button"
                    onClick={() => togglePortal(doc.id, !doc.visible_in_portal)}
                    className="inline-flex items-center gap-1 font-mono text-[#4B5563] hover:text-[#111827] cursor-pointer"
                  >
                    {doc.visible_in_portal ? (
                      <>
                        <Eye className="w-3.5 h-3.5 text-[#047857]" />
                        <span className="text-[#047857] font-medium">Client Visible</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5 text-[#9CA3AF]" />
                        <span>Private</span>
                      </>
                    )}
                  </button>
                  <div className="flex items-center gap-2.5">
                    <a
                      href={`/api/documents/${doc.id}/download`}
                      className="inline-flex items-center gap-1 font-mono text-[#4F46E5] hover:underline"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </a>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(doc)}
                      className="text-[#9CA3AF] hover:text-[#BE123C] cursor-pointer"
                      aria-label="Delete document"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      ) : (
        <DataTable>
          <DataTableHead>
            <tr>
              <th className="p-3.5">Document</th>
              <th className="p-3.5">Linked To</th>
              <th className="p-3.5">Category</th>
              <th className="p-3.5">Size</th>
              <th className="p-3.5">Visibility</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </DataTableHead>
          <DataTableBody>
            {filtered.map((doc) => {
              const client = clients.find((c) => c.id === doc.client_id);
              const project = projects.find((p) => p.id === doc.project_id);
              const badge = getFileTypeBadge(doc.file_name || '');

              return (
                <DataTableRow key={doc.id}>
                  <td className="p-3.5">
                    <div className="flex items-center gap-3">
                      <span className={`px-2 py-0.5 rounded-lg border font-mono text-[10px] font-bold shrink-0 ${badge.cls}`}>
                        {badge.label}
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold text-[#111827] truncate">{doc.title}</p>
                        <p className="text-[11px] font-mono text-[#6B7280] truncate">{doc.file_name}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-3.5 text-xs">
                    {client && (
                      <Link href={`/clients/${client.id}`} className="font-medium text-[#4F46E5] hover:underline block">
                        {client.company_name}
                      </Link>
                    )}
                    {project && (
                      <Link href={`/projects/${project.id}`} className="text-[#6B7280] hover:underline block">
                        {project.name}
                      </Link>
                    )}
                    {!client && !project && <span className="text-[#9CA3AF]">—</span>}
                  </td>
                  <td className="p-3.5 font-mono text-xs text-[#4B5563] uppercase">{doc.category}</td>
                  <td className="p-3.5 font-mono text-xs text-[#6B7280] tabular-nums">
                    {formatBytes(Number(doc.size_bytes || 0))}
                  </td>
                  <td className="p-3.5">
                    <button
                      type="button"
                      onClick={() => togglePortal(doc.id, !doc.visible_in_portal)}
                      className="inline-flex items-center gap-1.5 text-xs font-mono cursor-pointer"
                    >
                      {doc.visible_in_portal ? (
                        <>
                          <Eye className="w-3.5 h-3.5 text-[#047857]" />
                          <span className="text-[#047857] font-medium">Client Visible</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5 text-[#9CA3AF]" />
                          <span className="text-[#6B7280]">Private</span>
                        </>
                      )}
                    </button>
                  </td>
                  <td className="p-3.5 text-right whitespace-nowrap space-x-3">
                    <a
                      href={`/api/documents/${doc.id}/download`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F46E5] hover:underline"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </a>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(doc)}
                      className="text-[#9CA3AF] hover:text-[#BE123C] cursor-pointer align-middle"
                      aria-label="Delete document"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </DataTableRow>
              );
            })}
          </DataTableBody>
        </DataTable>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete Document?"
        description={`Permanently remove "${deleteTarget?.title || ''}" from your private storage vault?`}
        confirmLabel="Delete File"
        variant="danger"
        loading={deleting}
      />
    </div>
  );
}
