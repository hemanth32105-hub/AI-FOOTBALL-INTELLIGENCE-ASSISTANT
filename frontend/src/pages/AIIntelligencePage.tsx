import React, { useState, useEffect, useCallback } from 'react';
import { useMatch } from '../hooks/useMatch';
import { PageHeader } from '../components/common/PageHeader';
import { Sparkles, Bot } from 'lucide-react';

import {
  AIWorkspaceHeader,
  AIConversationSidebar,
  AIMessageList,
  AIMessageComposer,
  AIEvidenceDrawer,
  AIModelSelectorModal,
} from '../components/ai-intelligence';

import {
  getAIStatus,
  setAIModel,
  postAIChat,
  getAIConversations,
  getAIConversation,
  deleteAIConversation,
  triggerRAGReindex,
} from '../services/api';

import type {
  AIStatusResponse,
  AIConversationSummary,
  AIChatMessage,
  EvidenceItem,
  CoachingCitation,
} from '../types/ai';

export const AIIntelligencePage: React.FC = () => {
  const { selectedMatch } = useMatch();

  const [aiStatus, setAIStatus] = useState<AIStatusResponse | null>(null);
  const [activeModel, setActiveModel] = useState<string>('mistral:latest');
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [conversations, setConversations] = useState<AIConversationSummary[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AIChatMessage[]>([]);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isReindexing, setIsReindexing] = useState<boolean>(false);
  const [isModelModalOpen, setIsModelModalOpen] = useState<boolean>(false);

  // Evidence drawer state
  const [isEvidenceOpen, setIsEvidenceOpen] = useState<boolean>(false);
  const [selectedEvidence, setSelectedEvidence] = useState<EvidenceItem[]>([]);
  const [selectedCitations, setSelectedCitations] = useState<CoachingCitation[]>([]);

  // 1. Load AI Status & Models
  const fetchStatus = useCallback(async () => {
    try {
      const status = await getAIStatus();
      setAIStatus(status);
      setActiveModel(status.active_model);
      setAvailableModels(status.available_models || []);
    } catch (err) {
      console.error('Failed to load AI status:', err);
    }
  }, []);

  // 2. Load Conversations for current match
  const fetchConversations = useCallback(async () => {
    if (!selectedMatch) {
      setConversations([]);
      return;
    }
    try {
      const convList = await getAIConversations(selectedMatch.match_id);
      setConversations(convList);
    } catch (err) {
      console.error('Failed to load conversations:', err);
    }
  }, [selectedMatch]);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  useEffect(() => {
    fetchConversations();
    // Reset active session when match changes
    setActiveConversationId(null);
    setMessages([]);
  }, [fetchConversations]);

  // Load a specific conversation history
  const handleSelectConversation = async (id: string) => {
    try {
      setIsLoading(true);
      const detail = await getAIConversation(id);
      setActiveConversationId(id);
      setMessages(detail.messages || []);
    } catch (err) {
      console.error('Failed to load conversation history:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Start new conversation
  const handleNewConversation = () => {
    setActiveConversationId(null);
    setMessages([]);
  };

  // Delete conversation
  const handleDeleteConversation = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await deleteAIConversation(id);
      if (activeConversationId === id) {
        handleNewConversation();
      }
      fetchConversations();
    } catch (err) {
      console.error('Failed to delete conversation:', err);
    }
  };

  // Send message
  const handleSendMessage = async (text: string) => {
    if (!selectedMatch) return;
    setIsLoading(true);

    // Optimistically add user message
    const tempUserMsg: AIChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    try {
      const response = await postAIChat(
        selectedMatch.match_id,
        text,
        activeConversationId || undefined,
        activeModel
      );

      setActiveConversationId(response.conversation_id);
      setMessages((prev) => [...prev, response.message]);
      fetchConversations();
    } catch (err: any) {
      console.error('Error in chat request:', err);
      // Append error notification as assistant fallback message
      const errorMsg: AIChatMessage = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        content: `Error: Unable to process response. Please check local Ollama connectivity or try again. (${err?.message || 'Server error'})`,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  // Switch model
  const handleSwitchModel = async (model: string) => {
    const res = await setAIModel(model);
    setActiveModel(res.active_model);
    fetchStatus();
  };

  // Force re-indexing
  const handleReindex = async () => {
    setIsReindexing(true);
    try {
      await triggerRAGReindex();
      await fetchStatus();
    } catch (err) {
      console.error('Failed to reindex RAG:', err);
    } finally {
      setIsReindexing(false);
    }
  };

  // Open evidence drawer
  const handleOpenEvidence = (evidence: EvidenceItem[], citations: CoachingCitation[]) => {
    setSelectedEvidence(evidence);
    setSelectedCitations(citations);
    setIsEvidenceOpen(true);
  };

  if (!selectedMatch) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto">
        <PageHeader
          title="AI Football Intelligence"
          subtitle="Conversational match analysis engine grounded in StatsBomb event data and official GFCC coaching course documentation."
          phase="Phase 8 Complete"
          icon={<Sparkles className="w-6 h-6 text-emerald-400" />}
        />

        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-12 text-center space-y-4">
          <Bot className="w-12 h-12 text-slate-500 mx-auto" />
          <div className="space-y-1">
            <h3 className="text-lg font-semibold text-slate-200">
              No Match Selected
            </h3>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              Select a match from the Match Centre to conduct evidence-grounded tactical dialogues, player performance audits, and coaching queries.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      <PageHeader
        title="AI Football Intelligence"
        subtitle="Conversational match analysis engine grounded in StatsBomb event data and official GFCC coaching course documentation."
        phase="Phase 8 Complete"
        icon={<Sparkles className="w-6 h-6 text-emerald-400" />}
      />

      {/* Top Workspace Header */}
      <AIWorkspaceHeader
        selectedMatch={selectedMatch}
        aiStatus={aiStatus}
        activeModel={activeModel}
        onOpenModelModal={() => setIsModelModalOpen(true)}
        onReindex={handleReindex}
        isReindexing={isReindexing}
      />

      {/* Main Workspace Layout (Sidebar + Chat Area) */}
      <div className="flex flex-col md:flex-row gap-4">
        {/* Left Conversation Sessions Sidebar */}
        <AIConversationSidebar
          conversations={conversations}
          activeConversationId={activeConversationId}
          onSelectConversation={handleSelectConversation}
          onNewConversation={handleNewConversation}
          onDeleteConversation={handleDeleteConversation}
        />

        {/* Center Chat Thread & Composer Area */}
        <div className="flex-1 bg-slate-900/90 border border-slate-800 rounded-xl flex flex-col h-[650px] shadow-lg overflow-hidden">
          <AIMessageList
            messages={messages}
            isLoading={isLoading}
            onOpenEvidence={handleOpenEvidence}
          />

          <div className="p-3 bg-slate-950/60 border-t border-slate-800/80">
            <AIMessageComposer
              onSendMessage={handleSendMessage}
              isLoading={isLoading}
              disabled={!selectedMatch}
              homeTeam={selectedMatch?.home_team?.team_name || 'Home Team'}
              awayTeam={selectedMatch?.away_team?.team_name || 'Away Team'}
            />
          </div>
        </div>
      </div>

      {/* Evidence & Citations Slide-Out Drawer */}
      <AIEvidenceDrawer
        isOpen={isEvidenceOpen}
        onClose={() => setIsEvidenceOpen(false)}
        evidence={selectedEvidence}
        citations={selectedCitations}
      />

      {/* Model Selector Modal */}
      <AIModelSelectorModal
        isOpen={isModelModalOpen}
        onClose={() => setIsModelModalOpen(false)}
        availableModels={availableModels}
        activeModel={activeModel}
        onSelectModel={handleSwitchModel}
      />
    </div>
  );
};
