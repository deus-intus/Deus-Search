import { ChangeEvent, DragEvent, useRef, useState } from 'react';
import {
  BookOpen,
  FileText,
  FolderOpen,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { KnowledgeDocument } from '../engine/types';
import {
  isSupportedVaultFile,
  parseVaultFileToDocument,
  RawVaultFile,
} from '../engine/vaultParser';

interface VaultManagerViewProps {
  vaultName: string | null;
  vaultDocuments: KnowledgeDocument[];
  onImportVaultDocuments: (docs: KnowledgeDocument[], folderName: string | null) => void;
  onRemoveVaultDocument: (id: string) => void;
  onClearVault: () => void;
  onOpenNote: (doc: KnowledgeDocument) => void;
  onOpenAddNote: () => void;
  onGoToSearch: () => void;
}

async function readFilesToRaw(fileList: FileList | File[]): Promise<{
  rawFiles: RawVaultFile[];
  detectedFolder: string | null;
}> {
  const files = Array.from(fileList);
  const rawFiles: RawVaultFile[] = [];
  let detectedFolder: string | null = null;

  for (const file of files) {
    const webkitRel =
      (file as File & { webkitRelativePath?: string }).webkitRelativePath || '';
    const relPath = webkitRel || `vault/${file.name}`;

    if (!detectedFolder && webkitRel.includes('/')) {
      detectedFolder = webkitRel.split('/')[0];
    }

    if (!isSupportedVaultFile(relPath)) continue;

    try {
      const content = await file.text();
      rawFiles.push({
        relativePath: relPath,
        content,
        lastModifiedMs: file.lastModified || Date.now(),
      });
    } catch {
      // Skip unreadable file
    }
  }

  return { rawFiles, detectedFolder };
}

export function VaultManagerView({
  vaultName,
  vaultDocuments,
  onImportVaultDocuments,
  onRemoveVaultDocument,
  onClearVault,
  onOpenNote,
  onOpenAddNote,
  onGoToSearch,
}: VaultManagerViewProps) {
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const filesInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [vaultFilter, setVaultFilter] = useState('');

  const ingestFileList = async (files: FileList | File[]) => {
    setIsImporting(true);
    setStatusMessage(null);
    try {
      const { rawFiles, detectedFolder } = await readFilesToRaw(files);
      if (rawFiles.length === 0) {
        setStatusMessage(
          'No supported Markdown (.md, .markdown) or .txt files were found in that selection.'
        );
        return;
      }

      const docs = rawFiles.map((f, idx) =>
        parseVaultFileToDocument(f, Date.now() + idx)
      );
      onImportVaultDocuments(docs, detectedFolder);
      setStatusMessage(
        `Indexed ${docs.length} ${docs.length === 1 ? 'note' : 'notes'}${
          detectedFolder ? ` from "${detectedFolder}"` : ''
        } into deus-search-mcp.`
      );
    } finally {
      setIsImporting(false);
    }
  };

  const handleFolderChange = async (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      await ingestFileList(e.target.files);
    }
    e.target.value = '';
  };

  const handleFilesChange = async (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      await ingestFileList(e.target.files);
    }
    e.target.value = '';
  };

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await ingestFileList(e.dataTransfer.files);
    }
  };

  const filteredVaultDocs = vaultDocuments.filter((doc) => {
    const q = vaultFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      doc.title.toLowerCase().includes(q) ||
      doc.note_path.toLowerCase().includes(q) ||
      doc.tags.some((t) => t.toLowerCase().includes(q))
    );
  });

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <input
        ref={folderInputRef}
        type="file"
        aria-label="Select local vault folder"
        multiple
        webkitdirectory=""
        onChange={handleFolderChange}
        className="hidden"
      />
      <input
        ref={filesInputRef}
        type="file"
        aria-label="Import Markdown files"
        multiple
        accept=".md,.markdown,.txt"
        onChange={handleFilesChange}
        className="hidden"
      />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Local Vault Connection
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Connect your Obsidian or Markdown folder. Your notes are parsed locally in
            your browser (frontmatter, inline tags, heading anchors, and real file
            timestamps) and searched alongside live web results.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenAddNote}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            New Note
          </button>
          <button
            type="button"
            onClick={onGoToSearch}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            Back to Search
          </button>
        </div>
      </div>

      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`border border-dashed rounded-lg p-6 sm:p-8 text-center transition-colors ${
            isDragging
              ? 'border-blue-600 bg-blue-50/50'
              : 'border-slate-300 bg-slate-50/60'
          }`}
        >
          <FolderOpen
            className="w-7 h-7 text-blue-600 mx-auto mb-2.5"
            aria-hidden="true"
          />
          <h2 className="text-base font-semibold text-slate-900">
            {vaultName
              ? `Connected to "${vaultName}"`
              : 'Connect Your Local Markdown Vault'}
          </h2>
          <p className="text-sm text-slate-600 max-w-xl mx-auto mt-1">
            Select your vault directory or drop <span className="font-mono">.md</span>{' '}
            files here. Hidden <span className="font-mono">.obsidian</span> and{' '}
            <span className="font-mono">.git</span> directories are skipped automatically.
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              disabled={isImporting}
              onClick={() => folderInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              <FolderOpen className="w-4 h-4" aria-hidden="true" />
              {isImporting ? 'Indexing Vault...' : 'Connect Vault Folder'}
            </button>

            <button
              type="button"
              disabled={isImporting}
              onClick={() => filesInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              Import Markdown Files
            </button>
          </div>

          {statusMessage && (
            <p role="status" className="mt-4 text-xs font-medium text-blue-700">
              {statusMessage}
            </p>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-100">
          <div className="text-xs text-slate-600">
            <span className="font-mono tabular-nums text-slate-900 font-semibold">
              {vaultDocuments.length} vault {vaultDocuments.length === 1 ? 'note' : 'notes'} indexed
            </span>
          </div>

          {vaultDocuments.length > 0 && (
            <button
              type="button"
              onClick={onClearVault}
              className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:text-red-800 whitespace-nowrap self-start sm:self-auto"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Disconnect &amp; Clear Vault
            </button>
          )}
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Indexed Local Vault Notes
            </h2>
            <p className="text-xs text-slate-500">
              Stored locally in your browser and ranked with top source authority when searching
            </p>
          </div>

          {vaultDocuments.length > 0 && (
            <input
              type="search"
              aria-label="Filter indexed vault notes"
              placeholder="Filter vault notes..."
              value={vaultFilter}
              onChange={(e) => setVaultFilter(e.target.value)}
              className="w-full sm:w-64 px-3 py-1.5 text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          )}
        </div>

        {vaultDocuments.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <FileText className="w-6 h-6 text-slate-300 mx-auto" aria-hidden="true" />
            <p className="text-sm font-medium text-slate-700">
              No local vault notes connected yet
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Use &ldquo;Connect Vault Folder&rdquo; or &ldquo;Import Markdown Files&rdquo;
              above to index your local notes. Live web search remains available at any
              time from the Search tab.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-5">Title &amp; Path</th>
                  <th className="py-2.5 px-4">Tags</th>
                  <th className="py-2.5 px-4 text-right">Modified</th>
                  <th className="py-2.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredVaultDocs.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5">
                      <button
                        type="button"
                        onClick={() => onOpenNote(doc)}
                        className="font-medium text-slate-900 hover:text-blue-700 text-left block"
                      >
                        {doc.title}
                      </button>
                      <span className="font-mono text-[11px] text-slate-500">
                        {doc.note_path}#{doc.block_anchor}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500 max-w-xs truncate">
                      {doc.tags.join(' / ')}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {doc.last_modified}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenNote(doc)}
                          className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-900 font-medium"
                        >
                          <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                          Read
                        </button>
                        <button
                          type="button"
                          aria-label={`Remove ${doc.title}`}
                          onClick={() => onRemoveVaultDocument(doc.id)}
                          className="text-slate-400 hover:text-red-700 p-1 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
