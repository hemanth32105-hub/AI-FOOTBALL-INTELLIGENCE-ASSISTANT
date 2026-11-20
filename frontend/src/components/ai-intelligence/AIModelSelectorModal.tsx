import React, { useState } from 'react';
import { X, Cpu, Check, AlertCircle } from 'lucide-react';

interface AIModelSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  availableModels: string[];
  activeModel: string;
  onSelectModel: (model: string) => Promise<void>;
}

export const AIModelSelectorModal: React.FC<AIModelSelectorModalProps> = ({
  isOpen,
  onClose,
  availableModels,
  activeModel,
  onSelectModel,
}) => {
  const [selected, setSelected] = useState(activeModel);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSave = async () => {
    setIsSubmitting(true);
    setError(null);
    try {
      await onSelectModel(selected);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to switch model.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-md w-full p-5 shadow-2xl space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Cpu className="w-5 h-5 text-emerald-400" />
            <h3 className="text-base font-bold text-slate-100">Select Local LLM</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Description */}
        <p className="text-xs text-slate-400">
          e-RegragAI V2 connects directly to your local Ollama instance on port 11434. Select from your installed models below:
        </p>

        {error && (
          <div className="p-3 rounded-lg bg-red-950/50 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Model List */}
        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
          {availableModels.length === 0 ? (
            <div className="p-4 text-center text-slate-500 text-xs bg-slate-800/40 rounded-lg">
              No models detected in local Ollama.
              <div className="text-[11px] text-slate-600 mt-1">Run: ollama pull mistral:latest</div>
            </div>
          ) : (
            availableModels.map((model) => {
              const isCurrent = model === selected;
              return (
                <div
                  key={model}
                  onClick={() => setSelected(model)}
                  className={`flex items-center justify-between p-3 rounded-lg cursor-pointer border transition-all ${
                    isCurrent
                      ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-200'
                      : 'bg-slate-800/40 hover:bg-slate-800/80 border-slate-800 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs font-semibold">{model}</span>
                    {model === activeModel && (
                      <span className="text-[9px] bg-slate-700/80 text-emerald-400 px-1.5 py-0.5 rounded font-sans">
                        Active
                      </span>
                    )}
                  </div>
                  {isCurrent && <Check className="w-4 h-4 text-emerald-400" />}
                </div>
              );
            })
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isSubmitting || selected === activeModel}
            className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-semibold text-white transition-colors"
          >
            {isSubmitting ? 'Switching...' : 'Switch Model'}
          </button>
        </div>
      </div>
    </div>
  );
};
