"use client";

import React, { useState } from 'react';
import {
  Sparkles,
  Check,
  Loader2,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
} from 'lucide-react';
import {
  buildGeneralizedAgentPrompt,
  mintOrReuseMcpToken,
} from '@/lib/mcp-prompt';

interface McpSetupCardProps {
  projectId?: string;
  projectName?: string;
  compact?: boolean;
}

export default function McpSetupCard({
  projectId,
  projectName,
  compact = false,
}: McpSetupCardProps) {
  const [mcpToken, setMcpToken] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mintOrReuseToken = async (forceRefresh = false): Promise<string | null> => {
    setGenerating(true);
    setError(null);
    const token = await mintOrReuseMcpToken(mcpToken, forceRefresh);
    setGenerating(false);
    if (token) {
      setMcpToken(token);
      return token;
    }
    setError('Please sign in again to prepare your AI setup prompt.');
    return null;
  };

  const handleCopyPrompt = async (forceRefresh = false) => {
    const token = await mintOrReuseToken(forceRefresh);
    if (!token) return;

    try {
      await navigator.clipboard.writeText(
        buildGeneralizedAgentPrompt(token, { projectId, projectName })
      );
      setCopiedPrompt(true);
      setTimeout(() => {
        setCopiedPrompt(false);
      }, 2800);
    } catch {
      setError('Clipboard permission blocked. Open Preview prompt to copy manually.');
    }
  };

  const handleTogglePreview = async () => {
    const opening = !showPreview;
    setShowPreview(opening);
    if (opening && !mcpToken && !generating) {
      await mintOrReuseToken(false);
    }
  };

  const previewText = mcpToken
    ? buildGeneralizedAgentPrompt(mcpToken, { projectId, projectName })
    : '';

  return (
    <div
      className={
        compact
          ? 'space-y-3'
          : 'bg-white dark:bg-[#11151E] rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-[#232A3A] shadow-sm dark:shadow-none space-y-5'
      }
    >
      <div className="flex items-start space-x-3">
        {!compact && (
          <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-[#5B94FF] border border-transparent dark:border-blue-500/30 flex items-center justify-center shrink-0">
            <Sparkles size={20} />
          </div>
        )}
        <div className="min-w-0">
          <div className="flex items-center flex-wrap gap-2">
            <h3
              className={
                compact
                  ? 'text-xs font-black uppercase tracking-widest text-slate-900 dark:text-slate-100'
                  : 'text-sm font-black uppercase tracking-widest text-slate-900 dark:text-slate-100'
              }
            >
              Deploy with AI
            </h3>
            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-[#8AB4FF] border border-blue-100 dark:border-blue-500/30">
              Global Prompt
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            {projectId && projectName
              ? 'Copy one generalized prompt into any AI coding agent to connect globally and deploy this workspace.'
              : 'Copy one generalized prompt into Antigravity, Cursor, Claude Code, or any AI agent to connect globally.'}
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-rose-500/15 border border-red-200 dark:border-rose-500/30 text-xs font-bold text-red-600 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* Primary 1-Click Copy Prompt Action */}
      <button
        type="button"
        onClick={() => void handleCopyPrompt(false)}
        disabled={generating}
        className={`w-full ${compact ? 'py-3 px-4' : 'py-3.5 px-5'} rounded-xl ${
          copiedPrompt
            ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-500/20'
            : 'bg-[#0052FF] hover:bg-blue-700 shadow-blue-500/15'
        } text-white text-xs font-black uppercase tracking-wider shadow-md transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50`}
      >
        {generating ? (
          <>
            <Loader2 size={15} className="animate-spin" />
            <span>Preparing Prompt...</span>
          </>
        ) : copiedPrompt ? (
          <>
            <Check size={15} />
            <span>Copied! Paste in any AI chat</span>
          </>
        ) : (
          <>
            <Sparkles size={15} />
            <span>{compact ? 'Copy AI Prompt' : 'Copy Generalized AI Prompt'}</span>
          </>
        )}
      </button>

      {/* Compact 3-step micro-guide */}
      <div className="grid grid-cols-3 gap-1 bg-slate-50 dark:bg-[#161B26] border border-slate-200/80 dark:border-[#232A3A] rounded-xl p-2 text-[10px] sm:text-[11px] font-semibold text-slate-600 dark:text-slate-300 text-center">
        <span className="leading-tight">1. Copy</span>
        <span className="leading-tight border-x border-slate-200/80 dark:border-[#232A3A] px-1">2. Paste in AI</span>
        <span className="leading-tight">3. Enter</span>
      </div>

      {mcpToken && (
        <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center space-x-1.5">
          <ShieldAlert size={13} className="shrink-0 text-amber-600 dark:text-amber-400" />
          <span>Includes your private 90-day setup token — paste only in your AI agent and never commit to Git.</span>
        </p>
      )}

      {/* Inline Prompt Preview & Quiet Token Refresh (Zero Popups) */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => void handleTogglePreview()}
            disabled={generating}
            className="inline-flex items-center space-x-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 cursor-pointer disabled:opacity-50"
          >
            {showPreview ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            <span>{showPreview ? 'Hide prompt' : 'Preview prompt'}</span>
          </button>

          {!compact && mcpToken && (
            <button
              type="button"
              onClick={() => void handleCopyPrompt(true)}
              disabled={generating}
              className="inline-flex items-center space-x-1 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-[#5B94FF] cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={12} className={generating ? 'animate-spin' : ''} />
              <span>Refresh token</span>
            </button>
          )}
        </div>

        {showPreview && (
          mcpToken ? (
            <pre className="mt-2 p-4 max-h-64 overflow-y-auto rounded-2xl bg-black dark:bg-[#06080D] text-neutral-200 font-mono text-[11px] leading-relaxed overflow-x-auto whitespace-pre-wrap border border-neutral-800 dark:border-[#1F2636]">
              {previewText}
            </pre>
          ) : (
            <div className="mt-2 p-4 rounded-2xl bg-slate-50 dark:bg-[#161B26] border border-slate-200 dark:border-[#232A3A] text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center space-x-2">
              <Loader2 size={14} className="animate-spin text-[#0052FF]" />
              <span>Preparing your personal 90-day MCP token...</span>
            </div>
          )
        )}
      </div>
    </div>
  );
}
