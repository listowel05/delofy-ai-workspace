import React, { useState, useEffect } from 'react';
import { X, Palette, CheckCircle2, Code2, Lock } from 'lucide-react';
import api from '../api';

interface DesignSystemModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: any;
}

const DesignSystemModal: React.FC<DesignSystemModalProps> = ({ isOpen, onClose, currentUser }) => {
  const [instructions, setInstructions] = useState("");
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (currentUser?.design_system_rules) {
      setInstructions(currentUser.design_system_rules);
    }
  }, [currentUser]);

  if (!isOpen) return null;

  const handleSave = async () => {
    if (!currentUser?.is_pro) return;
    setIsSaving(true);
    try {
      await api.patch('/me/design-system', { rules: instructions });
      setIsSaved(true);
      setTimeout(() => {
        setIsSaved(false);
        onClose();
      }, 1500);
    } catch (error) {
      console.error("Failed to save design system rules");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 fade-in">
      <div className="bg-[var(--bg-primary)] w-full max-w-lg rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-800 flex flex-col overflow-hidden">
        
        <div className="px-6 py-5 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between bg-[var(--bg-secondary)]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-500">
              <Palette size={16} />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">Design System Rules</h2>
              <p className="text-[10px] text-[var(--text-secondary)]">Enforce global coding standards across all chats.</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors">
            <X size={16} />
          </button>
        </div>

        <div className="p-6 relative">
          {!currentUser?.is_pro && (
            <div className="absolute inset-0 z-20 bg-[var(--bg-primary)]/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
               <div className="w-12 h-12 bg-blue-500/10 rounded-full flex items-center justify-center text-blue-500 mb-3">
                  <Lock size={20} />
               </div>
               <h3 className="text-sm font-bold text-[var(--text-primary)] mb-1">Delofy Pro Feature</h3>
               <p className="text-xs text-[var(--text-secondary)] mb-4">Upgrade to Pro to enforce absolute architectural and design control over all AI generated code.</p>
            </div>
          )}

          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-medium text-[var(--text-primary)]">Global Component Instructions</label>
            <span className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 text-[var(--text-secondary)] rounded text-[9px] font-bold">PRO</span>
          </div>
          <p className="text-[10px] text-[var(--text-secondary)] mb-4">
            These instructions are invisibly prepended to the AI's system prompt for every code generation request in your workspace.
          </p>
          
          <div className="relative">
            <Code2 size={14} className="absolute left-3 top-3 text-gray-400" />
            <textarea 
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              className="w-full h-40 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl pl-9 pr-4 py-3 text-xs text-[var(--text-primary)] leading-relaxed focus:outline-none focus:border-blue-500 transition-colors resize-none custom-scrollbar"
              placeholder="E.g., Component files must use .tsx extension. Avoid default exports..."
            />
          </div>
        </div>

        <div className="px-6 py-4 bg-[var(--bg-secondary)] border-t border-gray-200 dark:border-gray-800 flex items-center justify-end">
          <button 
            onClick={handleSave}
            disabled={isSaved || isSaving || !currentUser?.is_pro}
            className="px-6 py-2 bg-[var(--text-primary)] text-[var(--bg-primary)] rounded-lg text-xs font-semibold hover:opacity-90 transition-opacity flex items-center gap-2 disabled:opacity-50"
          >
            {isSaving ? 'Saving...' : isSaved ? <><CheckCircle2 size={14} /> Saved</> : 'Save Rules'}
          </button>
        </div>

      </div>
    </div>
  );
};

export default DesignSystemModal;