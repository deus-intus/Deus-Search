import { FormEvent, useState } from 'react';
import { X } from 'lucide-react';
import { getTodayIsoDate } from '../engine/corpus';
import { ALL_SOURCES, KnowledgeDocument, SOURCE_LABELS, SourceType } from '../engine/types';

interface AddNoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddDocument: (doc: KnowledgeDocument) => void;
}

export function AddNoteModal({
  isOpen,
  onClose,
  onAddDocument,
}: AddNoteModalProps) {
  const [title, setTitle] = useState('');
  const [notePath, setNotePath] = useState('vault/research/new-note.md');
  const [source, setSource] = useState<SourceType>('my_notes');
  const [tagsRaw, setTagsRaw] = useState('knowledge_vault, semantic_search');
  const [excerpt, setExcerpt] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanExcerpt = excerpt.trim();

    if (!cleanTitle) {
      setError('Please enter a note title.');
      return;
    }
    if (cleanExcerpt.length < 15) {
      setError('Please enter an excerpt of at least 15 characters.');
      return;
    }

    const cleanPath =
      notePath.trim().replace(/^\/+/, '') ||
      `vault/notes/${cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`;
    const tags = tagsRaw
      .split(',')
      .map((t) => t.trim().toLowerCase().replace(/\s+/g, '_'))
      .filter(Boolean);

    const newDoc: KnowledgeDocument = {
      id: `doc-user-${Date.now()}`,
      note_path: cleanPath,
      block_anchor: 'sec-1',
      page_number: 1,
      title: cleanTitle,
      excerpt: cleanExcerpt,
      body: `${cleanTitle}. ${cleanExcerpt}`,
      source,
      tags: tags.length > 0 ? tags : ['knowledge_vault'],
      last_modified: getTodayIsoDate(),
      url: `obsidian://open?file=${encodeURIComponent(cleanPath)}`,
      http_status: 200,
    };

    onAddDocument(newDoc);
    setTitle('');
    setExcerpt('');
    setError('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-note-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
    >
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h2 id="add-note-title" className="text-base font-semibold text-slate-900">
            Add Note to Deus Knowledge Base
          </h2>
          <button
            type="button"
            aria-label="Close add note dialog"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <p role="alert" className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">
              {error}
            </p>
          )}

          <label className="block">
            <span className="block text-xs font-medium text-slate-700 mb-1">Title</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Grid Battery Inverter Field Summary"
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1">
                Vault Path
              </span>
              <input
                type="text"
                value={notePath}
                onChange={(e) => setNotePath(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono text-slate-800 bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1">
                Source Category
              </span>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value as SourceType)}
                className="w-full px-3 py-2 text-sm text-slate-800 bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {ALL_SOURCES.map((s) => (
                  <option key={s} value={s}>
                    {SOURCE_LABELS[s]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <span className="block text-xs font-medium text-slate-700 mb-1">
              Taxonomy Tags (comma-separated)
            </span>
            <input
              type="text"
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono text-slate-800 bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-slate-700 mb-1">
              Excerpt / Body Summary
            </span>
            <textarea
              rows={3}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="Write the key finding or excerpt to index in deus-search-mcp..."
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </label>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
            >
              Index Note
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
