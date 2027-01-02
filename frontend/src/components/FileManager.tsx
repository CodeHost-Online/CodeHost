"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { 
  File, 
  ChevronRight, 
  ChevronDown, 
  FileCode, 
  Trash2, 
  Save, 
  Plus, 
  Loader2,
  RefreshCw,
  FolderPlus,
  Search,
  PanelLeftOpen,
  X
} from 'lucide-react';
import { fetchApi } from '@/lib/api';

function formatBytes(bytes?: number): string {
  if (typeof bytes !== 'number' || bytes < 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function filterTree(items: FileItem[], query: string): FileItem[] {
  if (!query) return items;
  const q = query.toLowerCase();
  const out: FileItem[] = [];
  for (const item of items) {
    if (item.type === 'directory') {
      const children = item.children ? filterTree(item.children, query) : [];
      if (item.name.toLowerCase().includes(q) || children.length > 0) {
        out.push({ ...item, children });
      }
    } else if (item.name.toLowerCase().includes(q) || item.path.toLowerCase().includes(q)) {
      out.push(item);
    }
  }
  return out;
}

interface FileItem {
  name: string;
  path: string;
  type: 'file' | 'directory';
  size?: number;
  children?: FileItem[];
  updatedAt?: string;
}

interface FileManagerProps {
  projectId: string;
}

export default function FileManager({ projectId }: FileManagerProps) {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [fileContent, setFileContent] = useState<string>('');
  const [savedContent, setSavedContent] = useState<string>('');
  const [isLoadingFile, setIsLoadingFile] = useState(false);
  const [fileLoadError, setFileLoadError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [pendingAction, setPendingAction] = useState<{ type: 'switch' | 'delete'; path: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(['']));
  const [isDeploying, setIsDeploying] = useState(false);
  const [fileSearch, setFileSearch] = useState('');
  const [showMobileTree, setShowMobileTree] = useState(false);
  
  // Creation States
  const [showCreateModal, setShowCreateModal] = useState<'file' | 'folder' | null>(null);
  const [newItemName, setNewItemName] = useState('');
  const [targetPath, setTargetPath] = useState('');

  const isDirty = Boolean(selectedFile) && !isLoadingFile && !fileLoadError && fileContent !== savedContent;

  useEffect(() => {
    if (!showCreateModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowCreateModal(null);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [showCreateModal]);

  const fetchFiles = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetchApi(`/files/${projectId}`);
      setFiles(res.files);
    } catch (err) {
      setStatusMessage({ type: 'error', text: err instanceof Error ? err.message : 'Failed to list files' });
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchFiles();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchFiles]);

  const loadFileContent = async (path: string, force = false) => {
    if (!force && isDirty && selectedFile !== path) {
      setPendingAction({ type: 'switch', path });
      return;
    }
    try {
      setPendingAction(null);
      setStatusMessage(null);
      setSelectedFile(path);
      setIsLoadingFile(true);
      setFileLoadError(null);
      setFileContent('');
      setSavedContent('');
      const res = await fetchApi(`/files/${projectId}/content?filePath=${encodeURIComponent(path)}`);
      setFileContent(res.content);
      setSavedContent(res.content);
    } catch (err: unknown) {
      setFileLoadError(err instanceof Error ? err.message : 'Failed to load file');
    } finally {
      setIsLoadingFile(false);
    }
  };

  const saveFile = async () => {
    if (!selectedFile || isLoadingFile || fileLoadError) return;
    try {
      setSaving(true);
      setStatusMessage(null);
      await fetchApi(`/files/${projectId}`, {
        method: 'POST',
        body: JSON.stringify({ filePath: selectedFile, content: fileContent })
      });
      setSavedContent(fileContent);
      setStatusMessage({ type: 'success', text: `Saved ${selectedFile}` });
      void fetchFiles();
    } catch (err: unknown) {
      setStatusMessage({ type: 'error', text: err instanceof Error ? err.message : 'Failed to save file' });
    } finally {
      setSaving(false);
    }
  };

  const deleteFile = async (path: string, confirmed = false) => {
    if (!confirmed) {
      setPendingAction({ type: 'delete', path });
      return;
    }
    try {
      setPendingAction(null);
      setStatusMessage(null);
      await fetchApi(`/files/${projectId}?filePath=${encodeURIComponent(path)}`, { method: 'DELETE' });
      if (selectedFile === path) {
        setSelectedFile(null);
        setFileContent('');
        setSavedContent('');
      }
      setStatusMessage({ type: 'success', text: `Deleted ${path}` });
      void fetchFiles();
    } catch (err: unknown) {
      setStatusMessage({ type: 'error', text: err instanceof Error ? err.message : 'Delete failed' });
    }
  };

  const deploy = async () => {
    try {
      setIsDeploying(true);
      setStatusMessage(null);
      await fetchApi(`/files/${projectId}/deploy`, { method: 'POST' });
      setStatusMessage({ type: 'success', text: 'Deployment queued!' });
    } catch (err: unknown) {
      setStatusMessage({ type: 'error', text: err instanceof Error ? err.message : 'Deploy failed' });
    } finally {
      setIsDeploying(false);
    }
  };

  const toggleFolder = (path: string) => {
    const newExpanded = new Set(expandedFolders);
    if (newExpanded.has(path)) newExpanded.delete(path);
    else newExpanded.add(path);
    setExpandedFolders(newExpanded);
  };

  const handleCreate = async () => {
    if (!newItemName) return;
    try {
      setSaving(true);
      setStatusMessage(null);
      const filePath = targetPath ? `${targetPath}/${newItemName}` : newItemName;
      
      if (showCreateModal === 'file') {
        await fetchApi(`/files/${projectId}`, {
          method: 'POST',
          body: JSON.stringify({ filePath, content: '' })
        });
      } else {
        await fetchApi(`/files/${projectId}`, {
          method: 'POST',
          body: JSON.stringify({ filePath: `${filePath}/.keep`, content: '' })
        });
      }
      
      const createdType = showCreateModal;
      setShowCreateModal(null);
      setNewItemName('');
      await fetchFiles();
      if (createdType === 'file') {
        void loadFileContent(filePath, true);
      }
    } catch (err: unknown) {
      setStatusMessage({ type: 'error', text: err instanceof Error ? err.message : 'Failed to create item' });
    } finally {
      setSaving(false);
    }
  };

  const renderTree = (items: FileItem[], depth = 0) => {
    const visible = filterTree(items, fileSearch.trim());
    return visible.map((item) => {
      const isExpanded = Boolean(fileSearch.trim()) || expandedFolders.has(item.path);
      return (
      <div key={item.path}>
        <div 
          className={`group flex items-center py-1.5 px-3 rounded-lg cursor-pointer hover:bg-slate-100 dark:hover:bg-[#1C2230] transition-colors ${selectedFile === item.path ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-[#8AB4FF]' : 'text-slate-600 dark:text-slate-300'}`}
          style={{ paddingLeft: `${depth * 14 + 10}px` }}
          onClick={() => {
            if (item.type === 'directory') {
              toggleFolder(item.path);
            } else {
              void loadFileContent(item.path);
              setShowMobileTree(false);
            }
          }}
        >
          {item.type === 'directory' ? (
            isExpanded ? <ChevronDown size={14} className="mr-2 shrink-0" /> : <ChevronRight size={14} className="mr-2 shrink-0" />
          ) : (
            <FileCode size={14} className={`mr-2 shrink-0 ${selectedFile === item.path ? 'text-blue-500 dark:text-[#5B94FF]' : 'text-slate-400'}`} />
          )}
          
          <span className="text-xs sm:text-sm font-medium truncate flex-1">{item.name}</span>

          {item.type === 'file' && (item.name === 'Dockerfile' || item.name === '.dockerignore') && (
            <span
              title="Auto-generated by CodeHost"
              className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#1C2230] text-slate-400 mr-1 group-hover:hidden shrink-0"
            >
              Auto
            </span>
          )}

          {item.type === 'file' && typeof item.size === 'number' && (
            <span className="text-[10px] font-mono text-slate-400 mr-1.5 group-hover:hidden shrink-0">
              {formatBytes(item.size)}
            </span>
          )}
          
          <div className="hidden group-hover:flex items-center space-x-0.5 shrink-0">
            {item.type === 'directory' && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setTargetPath(item.path);
                  setShowCreateModal('file');
                }}
                className="p-1 text-slate-400 hover:text-blue-600 dark:hover:text-[#5B94FF] rounded cursor-pointer"
                title={`New file in ${item.name}`}
              >
                <Plus size={12} />
              </button>
            )}
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); deleteFile(item.path); }}
              className="p-1 text-slate-400 hover:text-red-500 dark:hover:text-rose-400 rounded cursor-pointer"
              title={`Delete ${item.name}`}
            >
              <Trash2 size={12} />
            </button>
          </div>
        </div>
        
        {item.type === 'directory' && isExpanded && item.children && (
          <div>{renderTree(item.children, depth + 1)}</div>
        )}
      </div>
      );
    });
  };

  return (
    <div className="bg-white dark:bg-[#11151E] rounded-3xl border border-slate-200 dark:border-[#232A3A] overflow-hidden shadow-sm dark:shadow-none flex flex-col lg:flex-row h-[620px] relative">
      {/* Sidebar (wide desktop fixed width, narrower screens collapsible drawer) */}
      <div className={`${showMobileTree ? 'flex absolute inset-y-0 left-0 z-20 bg-white dark:bg-[#0D1017] shadow-xl dark:shadow-black/60' : 'hidden lg:flex'} w-60 xl:w-64 shrink-0 border-r border-slate-100 dark:border-[#1B2230] dark:bg-[#0D1017] flex-col overflow-hidden`}>
        <div className="p-3.5 border-b border-slate-100 dark:border-[#1B2230] flex items-center justify-between">
           <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Project Files</h4>
           <div className="flex items-center space-x-1">
              <button 
                type="button"
                onClick={() => { setTargetPath(''); setShowCreateModal('file'); }}
                className="p-1 hover:bg-slate-100 dark:hover:bg-[#1C2230] rounded text-slate-500 dark:text-slate-400 dark:hover:text-slate-100 cursor-pointer" 
                title="New File"
              >
                <Plus size={14} />
              </button>
              <button 
                type="button"
                onClick={() => { setTargetPath(''); setShowCreateModal('folder'); }}
                className="p-1 hover:bg-slate-100 dark:hover:bg-[#1C2230] rounded text-slate-500 dark:text-slate-400 dark:hover:text-slate-100 cursor-pointer" 
                title="New Folder"
              >
                <FolderPlus size={14} />
              </button>
              <button type="button" onClick={fetchFiles} className="p-1 hover:bg-slate-100 dark:hover:bg-[#1C2230] rounded text-slate-500 dark:text-slate-400 dark:hover:text-slate-100 cursor-pointer" title="Refresh">
                <RefreshCw size={14} />
              </button>
              {showMobileTree && (
                <button type="button" onClick={() => setShowMobileTree(false)} className="lg:hidden p-1 hover:bg-slate-100 dark:hover:bg-[#1C2230] rounded text-slate-500 dark:text-slate-400 cursor-pointer" title="Close Files">
                  <X size={14} />
                </button>
              )}
           </div>
        </div>
        <div className="px-3 py-2 border-b border-slate-100 dark:border-[#1B2230]">
          <div className="relative">
            <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={fileSearch}
              onChange={(e) => setFileSearch(e.target.value)}
              placeholder="Filter files..."
              className="w-full pl-7 pr-6 py-1.5 bg-slate-50 dark:bg-[#161B26] border border-slate-200/80 dark:border-[#232A3A] rounded-lg text-xs text-slate-700 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-400 dark:focus:border-[#3B82F6]"
            />
            {fileSearch && (
              <button
                type="button"
                onClick={() => setFileSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-2 scrollbar-thin scrollbar-thumb-slate-200">
           {loading ? (
             <div className="h-full flex items-center justify-center"><Loader2 size={24} className="animate-spin text-slate-300 dark:text-slate-600" /></div>
           ) : (
             renderTree(files)
           )}
           {files.length === 0 && !loading && (
             <div className="p-4 text-center text-xs text-slate-400 italic">No files yet. Click + to create a file or upload a ZIP in Console.</div>
           )}
        </div>
      </div>

      {/* Editor Area */}
      <div className="flex-1 flex flex-col bg-slate-50/30 dark:bg-[#090B10] min-w-0">
        {/* Narrow/Mobile tree toggle strip */}
        <div className="lg:hidden px-4 py-2.5 bg-white dark:bg-[#11151E] border-b border-slate-100 dark:border-[#1B2230] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowMobileTree(true)}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#1C2230] text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
          >
            <PanelLeftOpen size={14} />
            <span>Files</span>
          </button>
          {selectedFile && (
            <span className="text-xs font-mono font-bold text-slate-600 dark:text-slate-300 truncate ml-3">{selectedFile}</span>
          )}
        </div>
        {statusMessage && (
          <div
            className={`px-6 py-2.5 text-xs font-bold flex items-center justify-between border-b ${
              statusMessage.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                : 'bg-red-50 dark:bg-rose-500/15 text-red-700 dark:text-rose-300 border-red-200 dark:border-rose-500/30'
            }`}
          >
            <span>{statusMessage.text}</span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="ml-4 font-black opacity-70 hover:opacity-100 cursor-pointer"
            >
              ×
            </button>
          </div>
        )}
        {pendingAction && (
          <div className="px-6 py-3 bg-amber-50 dark:bg-amber-500/15 border-b border-amber-200 dark:border-amber-500/30 flex items-center justify-between gap-4 text-xs">
            <span className="font-bold text-amber-900 dark:text-amber-200">
              {pendingAction.type === 'delete'
                ? `Permanently delete "${pendingAction.path}"?`
                : `You have unsaved changes in "${selectedFile}". Discard and switch to "${pendingAction.path}"?`}
            </span>
            <div className="flex items-center space-x-2 shrink-0">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="px-3 py-1 rounded-lg bg-white dark:bg-[#161B26] border border-amber-300 dark:border-amber-500/40 text-amber-900 dark:text-amber-200 font-bold hover:bg-amber-100 dark:hover:bg-[#1C2230] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (pendingAction.type === 'delete') {
                    void deleteFile(pendingAction.path, true);
                  } else {
                    void loadFileContent(pendingAction.path, true);
                  }
                }}
                className="px-3 py-1 rounded-lg bg-amber-900 dark:bg-amber-500 text-white dark:text-[#0A0B0F] font-bold hover:bg-amber-800 dark:hover:bg-amber-400 cursor-pointer"
              >
                {pendingAction.type === 'delete' ? 'Confirm Delete' : 'Discard Changes'}
              </button>
            </div>
          </div>
        )}
        {selectedFile ? (
          <>
            <div className="px-4 sm:px-5 py-3 bg-white dark:bg-[#11151E] border-b border-slate-100 dark:border-[#1B2230] flex flex-wrap items-center justify-between gap-2 min-w-0">
              <div className="flex items-center space-x-2 min-w-0 flex-1">
                 <File size={15} className="text-blue-500 dark:text-[#5B94FF] shrink-0" />
                 <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate" title={selectedFile}>{selectedFile}</span>
                 {isDirty && (
                   <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 text-[10px] font-black uppercase tracking-wider shrink-0">
                     Unsaved
                   </span>
                 )}
              </div>
              <div className="flex items-center space-x-2 shrink-0">
                 <button 
                  type="button"
                  onClick={saveFile}
                  disabled={saving || isLoadingFile || Boolean(fileLoadError)}
                  className="flex items-center space-x-1.5 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-500 disabled:opacity-50 transition-all shadow-sm whitespace-nowrap cursor-pointer"
                 >
                   {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                   <span>Save</span>
                 </button>
                 <button 
                  type="button"
                  onClick={deploy}
                  disabled={isDeploying}
                  className="flex items-center space-x-1.5 px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-500 disabled:opacity-50 transition-all shadow-sm whitespace-nowrap cursor-pointer"
                 >
                   {isDeploying ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                   <span>Deploy</span>
                 </button>
              </div>
            </div>
            <div className="flex-1 relative">
              <textarea 
                value={isLoadingFile ? 'Loading...' : fileLoadError ? `Error: ${fileLoadError}` : fileContent}
                readOnly={isLoadingFile || Boolean(fileLoadError)}
                onChange={(e) => setFileContent(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
                    e.preventDefault();
                    void saveFile();
                  }
                }}
                wrap="off"
                className="absolute inset-0 w-full h-full p-5 sm:p-6 font-mono text-xs sm:text-sm bg-transparent dark:bg-[#06080D] outline-none resize-none text-slate-700 dark:text-slate-200 leading-relaxed overflow-auto whitespace-pre"
                spellCheck={false}
              />
            </div>
            <div className="px-6 py-2 bg-white dark:bg-[#11151E] border-t border-slate-100 dark:border-[#1B2230] flex items-center justify-between text-[11px] font-mono text-slate-400">
              <span>
                {fileContent.split('\n').length} lines &middot; {fileContent.length} chars
              </span>
              <span>
                {selectedFile.includes('.') ? selectedFile.split('.').pop()?.toUpperCase() : 'TEXT'} &middot; Ctrl+S to save
              </span>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
             <FileCode size={48} className="mb-4 opacity-20" />
             <p className="text-sm font-medium">Select a file to edit</p>
          </div>
        )}
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 bg-slate-900/45 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in duration-200 p-4"
          onClick={() => setShowCreateModal(null)}
        >
           <div
             role="dialog"
             aria-modal="true"
             className="bg-white dark:bg-[#11151E] rounded-3xl p-8 shadow-2xl dark:shadow-black/70 w-full max-w-[400px] border border-slate-200 dark:border-[#232A3A]"
             onClick={(e) => e.stopPropagation()}
           >
              <h3 className="text-lg font-black text-slate-900 dark:text-slate-100 mb-2">Create New {showCreateModal === 'file' ? 'File' : 'Folder'}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
                {targetPath
                  ? <>Creating inside <span className="font-mono font-bold text-slate-700 dark:text-slate-200">{targetPath}/</span></>
                  : <>Enter a name for your new {showCreateModal}.</>}
              </p>
              
              <input 
                 autoFocus
                 type="text" 
                 placeholder={`my-${showCreateModal}${showCreateModal === 'file' ? '.js' : ''}`}
                 className="w-full p-4 bg-slate-50 dark:bg-[#161B26] rounded-2xl border border-slate-100 dark:border-[#232A3A] font-mono text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:focus:ring-blue-500/30 mb-6"
                 value={newItemName}
                 onChange={(e) => setNewItemName(e.target.value)}
                 onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              />
              
              <div className="flex items-center space-x-3">
                 <button 
                   onClick={() => setShowCreateModal(null)}
                   className="flex-1 py-3 px-4 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1C2230] cursor-pointer"
                 >
                   Cancel
                 </button>
                 <button 
                    onClick={handleCreate}
                    disabled={saving || !newItemName}
                    className="flex-1 py-3 px-4 bg-blue-600 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-blue-500 disabled:opacity-50 shadow-lg shadow-blue-600/20"
                 >
                    {saving ? <Loader2 size={14} className="animate-spin inline mr-2" /> : 'Create'}
                 </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
}
