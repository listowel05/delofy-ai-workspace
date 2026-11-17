import React, { useState } from 'react';
import { X, Search, ChevronLeft, ChevronRight, Cloud, Mail, Hash, GitBranch, Database, Plus, Check } from 'lucide-react';

interface CustomizeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CustomizeModal: React.FC<CustomizeModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'skills' | 'connectors' | 'plugins'>('connectors');
  const [activeSubTab, setActiveSubTab] = useState<'yours' | 'discover'>('discover');
  
  // Track which buttons have been clicked to show the "Coming in Pro 7.0" message
  const [clickedConnectors, setClickedConnectors] = useState<Set<string>>(new Set());

  if (!isOpen) return null;

  const handleConnectClick = (id: string) => {
    const newSet = new Set(clickedConnectors);
    newSet.add(id);
    setClickedConnectors(newSet);
  };

  const connectors = [
    { id: 'drive', name: 'Google Drive', desc: 'Search, read, and upload files instantly by Google', icon: <Cloud size={16} className="text-blue-500" /> },
    { id: 'gmail', name: 'Gmail', desc: 'Draft replies, summarize threads, & search your inbox by Google', icon: <Mail size={16} className="text-red-500" /> },
    { id: 'slack', name: 'Slack', desc: 'Read channel history and summarize team discussions', icon: <Hash size={16} className="text-purple-500" /> },
    { id: 'github', name: 'GitHub', desc: 'Pull repository context, review PRs, and read issues', icon: <GitBranch size={16} className="text-[var(--text-primary)]" /> },
    { id: 'postgres', name: 'PostgreSQL', desc: 'Direct read-only access to query live database schemas', icon: <Database size={16} className="text-blue-400" /> }
  ];

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 sm:p-6 fade-in">
      <div className="bg-[var(--bg-primary)] w-[95vw] sm:w-full max-w-[1000px] h-[90vh] sm:h-[85vh] rounded-2xl shadow-2xl border border-[var(--border-color)] flex flex-col overflow-hidden relative">
        
        {/* HEADER NAVIGATION - MOBILE RESPONSIVE */}
        <div className="flex flex-col sm:flex-row sm:h-16 border-b border-[var(--border-color)] flex-shrink-0 relative">
          
          {/* Top Row (Mobile) / Left Side (Desktop) */}
          <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-0 w-full sm:w-auto">
            <h2 className="text-[15px] font-serif font-semibold text-[var(--text-primary)] sm:mr-4">Customize</h2>
            
            {/* Close Button on Mobile (Moved to top right of screen) */}
            <button onClick={onClose} className="sm:hidden p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] rounded-lg transition-colors">
              <X size={18} />
            </button>
          </div>

          {/* Scrollable Tabs Wrapper */}
          <div className="flex items-center gap-4 px-4 sm:px-0 pb-3 sm:pb-0 overflow-x-auto custom-scrollbar flex-1 whitespace-nowrap">
            
            <div className="flex items-center gap-1 bg-[var(--bg-secondary)] border border-[var(--border-color)] p-1 rounded-lg flex-shrink-0">
              <button onClick={() => setActiveTab('skills')} className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${activeTab === 'skills' ? 'bg-[var(--bg-primary)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}>Skills</button>
              <button onClick={() => setActiveTab('connectors')} className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${activeTab === 'connectors' ? 'bg-[var(--bg-primary)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}>Connectors</button>
              <button onClick={() => setActiveTab('plugins')} className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${activeTab === 'plugins' ? 'bg-[var(--bg-primary)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}>Plugins</button>
            </div>
            
            <div className="hidden sm:block w-px h-4 bg-[var(--border-color)] mx-1"></div>
            
            <div className="flex items-center gap-4 text-xs font-medium flex-shrink-0">
              <button onClick={() => setActiveSubTab('yours')} className={`transition-colors pb-1 border-b-2 ${activeSubTab === 'yours' ? 'border-[var(--text-primary)] text-[var(--text-primary)]' : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}>Yours</button>
              <button onClick={() => setActiveSubTab('discover')} className={`transition-colors pb-1 border-b-2 ${activeSubTab === 'discover' ? 'border-[var(--text-primary)] text-[var(--text-primary)]' : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}>Discover</button>
            </div>

          </div>
          
          {/* Right Side Actions (Desktop) */}
          <div className="hidden sm:flex items-center gap-4 px-6">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-lg w-40 lg:w-48">
              <Search size={14} className="text-[var(--text-secondary)]" />
              <input type="text" placeholder="Search" className="w-full bg-transparent border-none outline-none text-xs text-[var(--text-primary)] placeholder-[var(--text-secondary)]" />
            </div>
            <button className="px-3 py-1.5 bg-[var(--text-primary)] text-[var(--bg-primary)] rounded-lg text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap">
              + Add
            </button>
            <button onClick={onClose} className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] rounded-lg transition-colors ml-2">
              <X size={16} />
            </button>
          </div>
        </div>

        {/* SCROLLABLE CONTENT */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-8">
          <div className="max-w-4xl mx-auto">
            
            {/* HERO BANNER */}
            <div className="bg-gradient-to-br from-green-50 to-blue-50 dark:from-green-900/10 dark:to-blue-900/10 border border-green-100 dark:border-green-900/30 rounded-2xl p-8 mb-6 sm:mb-10 relative overflow-hidden flex flex-col items-center justify-center text-center">
              <span className="text-[9px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2">Curated by Delofy</span>
              <h1 className="text-2xl font-serif text-[var(--text-primary)] mb-2">Delofy for Legal</h1>
              <p className="text-xs text-[var(--text-secondary)] mb-6">Draft, review, and research with the tools legal teams use.</p>
              
              <div className="flex items-center gap-3 mb-8">
                {/* Mock abstract icons for the hero */}
                <div className="w-10 h-10 bg-black rounded-xl flex items-center justify-center text-white"><span className="font-serif font-bold">H</span></div>
                <div className="w-10 h-10 bg-white border border-gray-200 rounded-xl flex items-center justify-center text-green-500 font-bold">T</div>
                <div className="w-10 h-10 bg-white border border-gray-200 rounded-xl flex items-center justify-center">
                  <div className="w-4 h-4 bg-red-500 rounded-sm rounded-tr-xl"></div>
                </div>
                <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white font-bold text-xs">nd</div>
                <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-bold text-xs">m</div>
              </div>
              
              <button className="px-4 sm:px-5 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full text-xs font-semibold text-[var(--text-primary)] hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors shadow-sm">
                Explore
              </button>

              <button className="absolute left-4 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/50 dark:bg-black/20 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                <ChevronLeft size={16} />
              </button>
              <button className="absolute right-4 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/50 dark:bg-black/20 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                <ChevronRight size={16} />
              </button>
            </div>

            {/* LIST SECTION */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">Top connectors</h3>
                <span className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 text-[var(--text-secondary)] rounded text-[9px] font-bold">PRO</span>
              </div>
              <button className="text-xs font-medium text-[var(--text-primary)] hover:underline flex items-center gap-1">
                Show all <ChevronRight size={12} />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {connectors.map((connector) => (
                <div key={connector.id} className="bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl p-4 flex items-start justify-between group hover:border-gray-300 dark:hover:border-gray-600 transition-colors">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-lg flex items-center justify-center shadow-sm flex-shrink-0">
                      {connector.icon}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        <h4 className="text-xs font-semibold text-[var(--text-primary)]">{connector.name}</h4>
                        <Check size={10} className="text-gray-400" />
                      </div>
                      <p className="text-[10px] text-[var(--text-secondary)] leading-relaxed pr-4">
                        {connector.desc}
                      </p>
                    </div>
                  </div>
                  <button 
                    onClick={() => handleConnectClick(connector.id)}
                    className={`flex-shrink-0 h-8 px-3 rounded-lg text-xs font-medium transition-colors ${
                      clickedConnectors.has(connector.id) 
                        ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800' 
                        : 'bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-[var(--text-primary)]'
                    }`}
                  >
                    {clickedConnectors.has(connector.id) ? 'Pro 7.0 Feature' : <Plus size={14} />}
                  </button>
                </div>
              ))}
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomizeModal;