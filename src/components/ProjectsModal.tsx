import React, { useEffect, useState } from 'react';
import {
  Cloud,
  FolderOpen,
  HardDrive,
  Loader2,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
  Check,
} from 'lucide-react';
import type { SavedProjectMeta } from '../types/editor';

interface ProjectsModalProps {
  open: boolean;
  onClose: () => void;
  projects: SavedProjectMeta[];
  activeProjectId: string | null;
  activeTitle: string;
  loading: boolean;
  saving: boolean;
  cloudConnected: boolean;
  onSaveCurrent: (asNew: boolean) => Promise<void>;
  onOpenProject: (id: string) => Promise<void>;
  onRenameProject: (id: string, title: string) => Promise<void>;
  onDeleteProject: (id: string) => Promise<void>;
  onNewProject: () => Promise<void>;
  onSignInGoogle: () => void;
}

function formatDate(ms: number): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return '';
  }
}

export const ProjectsModal: React.FC<ProjectsModalProps> = ({
  open,
  onClose,
  projects,
  activeProjectId,
  activeTitle,
  loading,
  saving,
  cloudConnected,
  onSaveCurrent,
  onOpenProject,
  onRenameProject,
  onDeleteProject,
  onNewProject,
  onSignInGoogle,
}) => {
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');

  useEffect(() => {
    if (!confirmDeleteId) return;
    const t = setTimeout(() => setConfirmDeleteId(null), 3000);
    return () => clearTimeout(t);
  }, [confirmDeleteId]);

  useEffect(() => {
    if (!open) {
      setEditingId(null);
      setConfirmDeleteId(null);
    }
  }, [open]);

  if (!open) return null;

  const commitRename = async (id: string) => {
    const trimmed = editTitle.trim();
    if (!trimmed) {
      setEditingId(null);
      return;
    }
    await onRenameProject(id, trimmed);
    setEditingId(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[86dvh] flex flex-col rounded-xl bg-[#131713] border border-[#242C24] shadow-[0_24px_80px_rgba(0,0,0,0.8)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#242C24] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div>
            <h2
              className="text-sm font-semibold text-[#F3F6F1] flex items-center gap-2"
              style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
            >
              <FolderOpen className="w-4 h-4 text-[#A3E635]" />
              Projects Gallery
            </h2>
            <p className="text-[11px] text-[#98A695] mt-0.5 flex items-center gap-1.5">
              {cloudConnected ? (
                <>
                  <Cloud className="w-3 h-3 text-[#A3E635]" />
                  <span>Synced to your Google cloud</span>
                </>
              ) : (
                <>
                  <HardDrive className="w-3 h-3" />
                  <span>Saved locally in browser</span>
                  <button
                    type="button"
                    onClick={onSignInGoogle}
                    className="text-[#A3E635] font-semibold hover:underline ml-1 cursor-pointer"
                  >
                    Sign in with Google
                  </button>
                </>
              )}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                await onNewProject();
                onClose();
              }}
              className="h-8 px-2.5 rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] text-xs font-medium text-[#E3E9E0] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New
            </button>
            {activeProjectId && (
              <button
                type="button"
                disabled={saving}
                onClick={() => onSaveCurrent(true)}
                className="h-8 px-2.5 rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] disabled:opacity-50 text-xs font-medium text-[#CBD5C8] inline-flex items-center gap-1.5 cursor-pointer"
              >
                Save Copy
              </button>
            )}
            <button
              type="button"
              disabled={saving}
              onClick={() => onSaveCurrent(false)}
              className="h-8 px-3 rounded-lg bg-[#84CC16] hover:bg-[#A3E635] disabled:opacity-60 text-xs font-semibold text-[#0A0D07] inline-flex items-center gap-1.5 cursor-pointer"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              {activeProjectId ? 'Save' : 'Save Project'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-[#98A695] hover:text-[#F3F6F1] rounded-md hover:bg-[#1A1F1A] cursor-pointer"
              aria-label="Close projects gallery"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Active project bar */}
        <div className="px-5 py-2 bg-[#0E110E] border-b border-[#242C24] flex items-center justify-between gap-2 text-[11px] shrink-0">
          <span className="text-[#98A695] truncate">
            Active project:{' '}
            <span className="text-[#F3F6F1] font-medium">{activeTitle}</span>
          </span>
          <span className="font-mono tabular-nums text-[#637061] shrink-0">
            {projects.length} saved
          </span>
        </div>

        {/* Grid */}
        <div className="flex-1 overflow-y-auto studio-scroll p-5">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-2 text-xs text-[#98A695]">
              <Loader2 className="w-5 h-5 animate-spin text-[#A3E635]" />
              Loading saved projects...
            </div>
          ) : projects.length === 0 ? (
            <div className="py-14 px-6 rounded-xl border border-dashed border-[#242C24] bg-[#090B09]/60 text-center space-y-2">
              <p className="text-sm font-medium text-[#F3F6F1]">No saved projects yet</p>
              <p className="text-xs text-[#637061] max-w-sm mx-auto leading-relaxed">
                Click <span className="text-[#A3E635] font-medium">Save Project</span> to save all slides and images so you can reopen them anytime.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {projects.map((prj) => {
                const isActive = prj.id === activeProjectId;
                const isConfirming = confirmDeleteId === prj.id;
                const isEditing = editingId === prj.id;
                return (
                  <div
                    key={prj.id}
                    className={`group rounded-xl overflow-hidden border bg-[#1A1F1A] transition-colors flex flex-col ${
                      isActive
                        ? 'border-[#84CC16] ring-1 ring-[#84CC16]/40'
                        : 'border-[#242C24] hover:border-[#4C5E47]'
                    }`}
                  >
                    <button
                      type="button"
                      disabled={openingId === prj.id}
                      onClick={async () => {
                        setOpeningId(prj.id);
                        try {
                          await onOpenProject(prj.id);
                          onClose();
                        } finally {
                          setOpeningId(null);
                        }
                      }}
                      className="relative w-full aspect-[4/3] bg-[#090B09] overflow-hidden flex items-center justify-center cursor-pointer"
                    >
                      {prj.thumbnailDataUrl ? (
                        <img
                          src={prj.thumbnailDataUrl}
                          alt={prj.title}
                          className="w-full h-full object-contain transition-transform duration-200 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <FolderOpen className="w-8 h-8 text-[#313B31]" />
                      )}
                      {openingId === prj.id && (
                        <div className="absolute inset-0 bg-black/65 flex items-center justify-center">
                          <Loader2 className="w-5 h-5 animate-spin text-[#A3E635]" />
                        </div>
                      )}
                      <span className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded bg-black/75 text-[10px] font-mono tabular-nums text-[#E3E9E0]">
                        {prj.slideCount} {prj.slideCount === 1 ? 'slide' : 'slides'}
                      </span>
                    </button>

                    <div className="p-3 border-t border-[#242C24] flex flex-col gap-1.5">
                      {isEditing ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            void commitRename(prj.id);
                          }}
                          className="flex items-center gap-1"
                        >
                          <input
                            type="text"
                            value={editTitle}
                            maxLength={80}
                            autoFocus
                            onChange={(e) => setEditTitle(e.target.value)}
                            onBlur={() => void commitRename(prj.id)}
                            className="flex-1 min-w-0 h-7 px-2 rounded bg-[#090B09] border border-[#84CC16] text-xs text-[#F3F6F1] outline-none"
                          />
                          <button
                            type="submit"
                            className="p-1 text-[#A3E635] cursor-pointer"
                            aria-label="Save name"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </form>
                      ) : (
                        <div className="flex items-center justify-between gap-2 min-w-0">
                          <span className="text-xs font-medium text-[#F3F6F1] truncate">
                            {prj.title}
                          </span>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(prj.id);
                                setEditTitle(prj.title);
                              }}
                              className="p-1 text-[#637061] hover:text-[#F3F6F1] cursor-pointer"
                              title="Rename project"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (!isConfirming) {
                                  setConfirmDeleteId(prj.id);
                                  return;
                                }
                                setConfirmDeleteId(null);
                                void onDeleteProject(prj.id);
                              }}
                              className={`px-1 py-0.5 rounded text-[10px] cursor-pointer ${
                                isConfirming
                                  ? 'bg-[#7F1D1D] text-white font-medium'
                                  : 'text-[#637061] hover:text-[#FCA5A5]'
                              }`}
                              title={isConfirming ? 'Click again to delete permanently' : 'Delete project'}
                            >
                              {isConfirming ? 'Delete?' : <Trash2 className="w-3 h-3" />}
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-between text-[10px] text-[#637061] font-mono tabular-nums">
                        <span>
                          {prj.width}×{prj.height}
                        </span>
                        <span>{formatDate(prj.updatedAt)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
