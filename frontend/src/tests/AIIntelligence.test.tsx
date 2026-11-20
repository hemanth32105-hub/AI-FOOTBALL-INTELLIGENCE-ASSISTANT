import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { MatchProvider } from '../context/MatchContext';
import { useMatch } from '../hooks/useMatch';
import { AIIntelligencePage } from '../pages/AIIntelligencePage';
import * as api from '../services/api';
import type {
  AIStatusResponse,
  AIConversationSummary,
  AIConversationDetail,
  AIChatResponse,
  AIModelListResponse,
} from '../types/ai';

const MatchSelectorHelper: React.FC<{ initialMatchId?: number | null }> = ({
  initialMatchId,
}) => {
  const { selectMatch, clearSelectedMatch } = useMatch();

  React.useEffect(() => {
    if (initialMatchId) {
      selectMatch(initialMatchId);
    }
  }, [initialMatchId, selectMatch]);

  return (
    <div className="hidden">
      <button
        data-testid="test-select-3857276"
        onClick={() => selectMatch(3857276)}
      >
        Select 3857276
      </button>
      <button data-testid="test-clear" onClick={() => clearSelectedMatch()}>
        Clear
      </button>
    </div>
  );
};

const mockAIStatus: AIStatusResponse = {
  ollama_available: true,
  ollama_endpoint: 'http://127.0.0.1:11434',
  active_model: 'mistral:latest',
  available_models: ['mistral:latest', 'llama2:latest'],
  rag_indexed: true,
  rag_document_count: 1,
  rag_chunk_count: 37,
};

const mockModelList: AIModelListResponse = {
  models: ['mistral:latest', 'llama2:latest'],
  active_model: 'mistral:latest',
};

const mockConversations: AIConversationSummary[] = [
  {
    conversation_id: 'conv-test-1',
    match_id: 3857276,
    title: 'Canada vs Morocco Tactical Analysis',
    created_at: '2026-11-20T20:00:00Z',
    updated_at: '2026-11-20T20:05:00Z',
    message_count: 2,
  },
  {
    conversation_id: 'conv-test-2',
    match_id: 3857276,
    title: 'Player Hakim Ziyech Analysis',
    created_at: '2026-11-20T20:10:00Z',
    updated_at: '2026-11-20T20:15:00Z',
    message_count: 4,
  },
];

const mockConversationDetail: AIConversationDetail = {
  conversation_id: 'conv-test-1',
  match_id: 3857276,
  title: 'Canada vs Morocco Tactical Analysis',
  created_at: '2026-11-20T20:00:00Z',
  updated_at: '2026-11-20T20:05:00Z',
  messages: [
    {
      id: 'msg-user-1',
      role: 'user',
      content: 'Explain Morocco defensive structure against Canada',
      timestamp: '2026-11-20T20:01:00Z',
    },
    {
      id: 'msg-asst-1',
      role: 'assistant',
      content:
        'Morocco set up in a disciplined mid-block (4-3-3 shape), denying space between the lines.',
      timestamp: '2026-11-20T20:01:05Z',
      intent: 'TACTICAL_ANALYSIS',
      evidence: [
        {
          category: 'tactical',
          metric: 'Morocco Formation',
          value: '4-3-3',
          context: 'StatsBomb 360 Event Stream',
        },
      ],
      citations: [
        {
          document_name: 'gfcc-part-2.pdf',
          page_number: 14,
          chunk_id: 'chunk-14',
          similarity_score: 0.88,
          excerpt: 'Compact mid-block defensive organization principle',
        },
      ],
    },
  ],
};

const mockChatReply: AIChatResponse = {
  conversation_id: 'conv-new-1',
  message: {
    id: 'msg-reply-1',
    role: 'assistant',
    content: 'Morocco scored in the 4th minute through Hakim Ziyech after a defensive turnover.',
    timestamp: '2026-11-20T20:02:00Z',
    intent: 'GENERAL_MATCH_ANALYSIS',
    evidence: [
      {
        category: 'match_facts',
        metric: 'Canada vs Morocco Score',
        value: '1 - 2',
        context: 'StatsBomb Core Match Service',
      },
    ],
    citations: [],
  },
  intent: 'GENERAL_MATCH_ANALYSIS',
  model_used: 'mistral:latest',
  execution_time_seconds: 0.15,
};

const renderAIIntelligencePage = (initialMatchId: number | null = 3857276) => {
  return render(
    <BrowserRouter>
      <MatchProvider>
        <MatchSelectorHelper initialMatchId={initialMatchId} />
        <AIIntelligencePage />
      </MatchProvider>
    </BrowserRouter>
  );
};

describe('AIIntelligencePage Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    vi.spyOn(api, 'getMatchDetails').mockResolvedValue({
      match_id: 3857276,
      match_date: '2022-12-01',
      competition_id: 43,
      competition_name: 'FIFA World Cup',
      season_id: 106,
      season_name: '2022',
      home_team: { team_id: 1833, team_name: 'Canada' },
      away_team: { team_id: 788, team_name: 'Morocco' },
      home_score: 1,
      away_score: 2,
      has_360: true,
    } as any);

    vi.spyOn(api, 'getMatchAvailability').mockResolvedValue({
      match_id: 3857276,
      metadata: 'AVAILABLE',
      events: 'AVAILABLE',
      lineups: 'AVAILABLE',
      three_sixty: 'AVAILABLE',
    } as any);

    vi.spyOn(api, 'getMatchStatistics').mockResolvedValue({} as any);
    vi.spyOn(api, 'getMatchLineups').mockResolvedValue([]);
    vi.spyOn(api, 'getMatchEvents').mockResolvedValue({ match_id: 3857276, events: [] } as any);

    vi.spyOn(api, 'getAIStatus').mockResolvedValue(mockAIStatus);
    vi.spyOn(api, 'getAIModels').mockResolvedValue(mockModelList);
    vi.spyOn(api, 'getAIConversations').mockResolvedValue(mockConversations);
    vi.spyOn(api, 'getAIConversation').mockResolvedValue(mockConversationDetail);
    vi.spyOn(api, 'postAIChat').mockResolvedValue(mockChatReply);
    vi.spyOn(api, 'setAIModel').mockResolvedValue({
      models: ['mistral:latest', 'llama2:latest'],
      active_model: 'llama2:latest',
    });
    vi.spyOn(api, 'deleteAIConversation').mockResolvedValue({ status: 'ok', conversation_id: 'conv-test-1' });
    vi.spyOn(api, 'triggerRAGReindex').mockResolvedValue({
      status: 'ok',
      documents_indexed: 1,
      total_chunks: 37,
      duration_seconds: 0.8,
      documents: ['gfcc-part-2.pdf'],
    });
  });

  it('renders the AI Intelligence workspace and loads initial state', async () => {
    renderAIIntelligencePage(3857276);

    await waitFor(() => {
      expect(screen.getByText('AI Football Intelligence')).toBeTruthy();
    });

    expect(api.getAIStatus).toHaveBeenCalled();
    await waitFor(() => {
      expect(api.getAIConversations).toHaveBeenCalledWith(3857276);
    });
  });

  it('displays conversations in the sidebar', async () => {
    renderAIIntelligencePage(3857276);

    await waitFor(() => {
      expect(
        screen.getByText('Canada vs Morocco Tactical Analysis')
      ).toBeTruthy();
      expect(
        screen.getByText('Player Hakim Ziyech Analysis')
      ).toBeTruthy();
    });
  });

  it('loads conversation messages when a conversation is selected', async () => {
    renderAIIntelligencePage(3857276);

    await waitFor(() => {
      expect(
        screen.getByText('Canada vs Morocco Tactical Analysis')
      ).toBeTruthy();
    });

    fireEvent.click(screen.getByText('Canada vs Morocco Tactical Analysis'));

    await waitFor(() => {
      expect(api.getAIConversation).toHaveBeenCalledWith('conv-test-1');
      expect(
        screen.getByText('Explain Morocco defensive structure against Canada')
      ).toBeTruthy();
      expect(
        screen.getByText(/Morocco set up in a disciplined mid-block/)
      ).toBeTruthy();
    });
  });

  it('opens evidence drawer when evidence button is clicked', async () => {
    renderAIIntelligencePage(3857276);

    await waitFor(() => {
      expect(
        screen.getByText('Canada vs Morocco Tactical Analysis')
      ).toBeTruthy();
    });

    fireEvent.click(screen.getByText('Canada vs Morocco Tactical Analysis'));

    await waitFor(() => {
      expect(
        screen.getByText(/Morocco set up in a disciplined mid-block/)
      ).toBeTruthy();
    });

    const evidenceButton = screen.getByRole('button', { name: /Verified Evidence/i });
    expect(evidenceButton).toBeTruthy();
    fireEvent.click(evidenceButton);

    await waitFor(() => {
      expect(screen.getByText('Analytical Evidence & Sources')).toBeTruthy();
      expect(screen.getByText('Morocco Formation')).toBeTruthy();
      expect(screen.getByText('4-3-3')).toBeTruthy();
      expect(screen.getByText(/gfcc-part-2.pdf/)).toBeTruthy();
      expect(screen.getByText(/Page 14/)).toBeTruthy();
    });
  });

  it('sends user message and displays assistant response', async () => {
    renderAIIntelligencePage(3857276);

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/Ask about Canada vs Morocco/i)).toBeTruthy();
    });

    const textarea = screen.getByPlaceholderText(/Ask about Canada vs Morocco/i);
    fireEvent.change(textarea, { target: { value: 'How did Morocco score the first goal?' } });

    const sendButton = screen.getByRole('button', { name: /Send query/i });
    fireEvent.click(sendButton);

    await waitFor(() => {
      expect(api.postAIChat).toHaveBeenCalledWith(
        3857276,
        'How did Morocco score the first goal?',
        undefined,
        'mistral:latest'
      );
      expect(
        screen.getByText(/Morocco scored in the 4th minute through Hakim Ziyech/)
      ).toBeTruthy();
    });
  });

  it('opens model selector and allows model switching', async () => {
    renderAIIntelligencePage(3857276);

    await waitFor(() => {
      expect(screen.getByText('mistral:latest')).toBeTruthy();
    });

    const modelBadge = screen.getByText('mistral:latest');
    fireEvent.click(modelBadge);

    await waitFor(() => {
      expect(screen.getByText('Select Local LLM')).toBeTruthy();
      expect(screen.getByText('llama2:latest')).toBeTruthy();
    });

    fireEvent.click(screen.getByText('llama2:latest'));
    fireEvent.click(screen.getByText('Switch Model'));

    await waitFor(() => {
      expect(api.setAIModel).toHaveBeenCalledWith('llama2:latest');
    });
  });

  it('prompts to select match when no match is active', async () => {
    renderAIIntelligencePage(null);

    await waitFor(() => {
      expect(screen.getByText('No Match Selected')).toBeTruthy();
      expect(
        screen.getByText(/Select a match from the Match Centre/i)
      ).toBeTruthy();
    });
  });
});
