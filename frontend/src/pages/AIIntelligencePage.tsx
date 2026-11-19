import React from 'react';
import { Sparkles, Bot } from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';

export const AIIntelligencePage: React.FC = () => {
  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Football Intelligence"
        subtitle="Tactical intelligence assistant powered by local Ollama (Llama 2), FIFA coaching curriculum RAG, and automated match reports."
        phase="Phase 8 Target"
        icon={<Sparkles className="w-6 h-6" />}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card pitchAccent title="Local Ollama Inference" subtitle="Offline LLM Engine">
          <p className="text-xs text-slate-400">
            Powered by local <code className="text-emerald-400 font-mono">llama2:latest</code> or <code className="text-emerald-400 font-mono">mistral:latest</code> without cloud dependency or paid API tokens.
          </p>
          <div className="mt-4 flex items-center gap-2">
            <Badge variant="green" size="sm">Local Ollama</Badge>
            <Badge variant="gray" size="sm">100% Private</Badge>
          </div>
        </Card>

        <Card title="Tactical RAG Knowledge Base" subtitle="FAISS Vector Index">
          <p className="text-xs text-slate-400">
            FIFA Grassroots Coaching Course (GFCC) curriculum semantic vector retrieval using SentenceTransformers and FAISS index.
          </p>
          <div className="mt-4">
            <Badge variant="blue" size="sm">FAISS Vector Search</Badge>
          </div>
        </Card>

        <Card title="Automated Match Report" subtitle="Tactical Synthesis">
          <p className="text-xs text-slate-400">
            Generates structured post-match tactical critiques, analyzing pressing efficacy, tactical vulnerability, and strategic adjustments.
          </p>
          <div className="mt-4">
            <Badge variant="yellow" size="sm">Tactical Critique</Badge>
          </div>
        </Card>
      </div>

      <Card className="border-dashed border-emerald-900/50">
        <div className="text-center py-12 space-y-3">
          <Bot className="w-10 h-10 text-emerald-500/40 mx-auto" />
          <h3 className="text-base font-semibold text-slate-200">
            Local AI Engine Scaffolded
          </h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Ready to interface with local Ollama on port 11434 and the FAISS vector database during Phase 8.
          </p>
        </div>
      </Card>
    </div>
  );
};
