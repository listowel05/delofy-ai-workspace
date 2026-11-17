import React, { useState } from 'react';
import { 
  X, CheckCircle2, ArrowUpRight, Send, Search, ChevronRight, ChevronDown,
  Home, MessageSquare, HelpCircle, Loader2, BookOpen, Clock, Mail, Phone,
  Code2, CreditCard
} from 'lucide-react';
import api from '../api';

interface HelpCenterProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser?: any; 
}

const HelpCenter: React.FC<HelpCenterProps> = ({ isOpen, onClose, currentUser }) => {
  const [activeTab, setActiveTab] = useState<'home' | 'messages' | 'help' | 'faq' | 'support_info'>('home');
  const [messageText, setMessageText] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isSending, setIsSending] = useState(false);
  
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  if (!isOpen) return null;

  const handleSendMessage = async () => {
    if (!messageText.trim()) return;
    setIsSending(true);
    
    const structuredMessage = `
Name: ${currentUser?.first_name || 'User'} ${currentUser?.last_name || ''}
Email: ${currentUser?.email || 'Unknown'}
Phone: ${phoneNumber || 'Not provided'}
------------------------
Message:
${messageText}
    `.trim();

    try {
      await api.post('/support/message', { message: structuredMessage });
      setMessageText('');
      setPhoneNumber('');
      setActiveTab('home');
      alert('Message sent successfully. Our support team will reach out soon.');
    } catch (error) {
      console.error("Failed to send support message");
      alert('Failed to send message. Please try again later.');
    } finally {
      setIsSending(false);
    }
  };

  const faqs = [
    {
      q: "What AI models power Delofy Technologies?",
      a: "Delofy utilizes a proprietary Multi-Model Gateway, primarily featuring Delofy Plus 4.0 for rapid reasoning and Delofy Pro 6.0 for complex, deep-context analytical tasks."
    },
    {
      q: "How does the Project Memory Engine work?",
      a: "As you chat within a specific Project, Delofy automatically compresses your conversation history into a structured JSON blueprint. This grants the AI long-term contextual awareness of your specific project goals and codebase without consuming excessive tokens."
    },
    {
      q: "Are my uploaded context files secure?",
      a: "Absolutely. All files uploaded to a Project are stored in highly secure, isolated directories. The Docker execution engine runs all file parsing and sandbox operations in a restricted, network-isolated container."
    },
    {
      q: "What happens when I hit my daily request limit?",
      a: "Free tier users have 110 daily requests, while Pro users have 230. Once limits are hit, Delofy Shield kicks in, granting limited fallback requests via an alternate model cluster to ensure zero downtime."
    },
    {
      q: "How do I manage my billing and invoices?",
      a: "You can manage your subscription, switch between USD and GHS currencies, and download past invoices directly from the 'Billing' tab inside the Settings modal."
    }
  ];

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 w-[360px] h-[580px] max-h-[calc(100vh-32px)] bg-white dark:bg-[#1a1a1a] rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-800 flex flex-col z-[500] overflow-hidden transition-all duration-300 transform origin-bottom-right">
      
      {/* PREMIUM DARK HEADER */}
      <div className="bg-[#1e1e1e] px-5 pt-6 pb-8 relative flex-shrink-0">
        <button onClick={onClose} className="absolute top-3 right-3 text-gray-400 hover:text-white transition-colors">
          <X size={16} />
        </button>
        {activeTab === 'home' && (
            <h2 className="text-white text-lg font-medium tracking-tight leading-tight fade-in">
              Need support?<br />How can we help?
            </h2>
        )}
        {activeTab === 'messages' && (
            <div className="flex items-center gap-3 fade-in">
                <button onClick={() => setActiveTab('home')} className="text-gray-400 hover:text-white"><ChevronRight size={16} className="rotate-180"/></button>
                <h2 className="text-white text-lg font-medium tracking-tight leading-tight">Send a message</h2>
            </div>
        )}
        {activeTab === 'faq' && (
            <div className="flex items-center gap-3 fade-in">
                <button onClick={() => setActiveTab('home')} className="text-gray-400 hover:text-white"><ChevronRight size={16} className="rotate-180"/></button>
                <h2 className="text-white text-lg font-medium tracking-tight leading-tight">Delofy FAQ</h2>
            </div>
        )}
        {activeTab === 'support_info' && (
            <div className="flex items-center gap-3 fade-in">
                <button onClick={() => setActiveTab('home')} className="text-gray-400 hover:text-white"><ChevronRight size={16} className="rotate-180"/></button>
                <h2 className="text-white text-lg font-medium tracking-tight leading-tight">Contact Developer</h2>
            </div>
        )}
        {activeTab === 'help' && (
            <h2 className="text-white text-lg font-medium tracking-tight leading-tight fade-in">
              Knowledge Base
            </h2>
        )}
      </div>

      {/* SCROLLABLE CONTENT AREA */}
      <div className="flex-1 overflow-y-auto bg-gray-50 dark:bg-[#151515] p-3 custom-scrollbar relative -mt-4">
        
        {/* HOME TAB */}
        {activeTab === 'home' && (
          <div className="space-y-3 fade-in">
            <div className="bg-white dark:bg-[#252525] border border-gray-200 dark:border-gray-800 rounded-xl p-3 flex items-start gap-3 shadow-sm hover:border-gray-300 dark:hover:border-gray-700 transition-colors">
              <CheckCircle2 size={16} className="text-green-500 flex-shrink-0 mt-0.5" />
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-[var(--text-primary)]">Status: All Systems Operational</span>
                <span className="text-[10px] text-[var(--text-secondary)] mt-0.5">Updated just now</span>
              </div>
            </div>

            <button onClick={() => setActiveTab('faq')} className="w-full bg-white dark:bg-[#252525] border border-gray-200 dark:border-gray-800 rounded-xl p-3 flex items-center justify-between shadow-sm hover:border-gray-300 dark:hover:border-gray-700 transition-colors group">
              <span className="text-xs font-medium text-[var(--text-primary)] group-hover:text-blue-500 transition-colors">Delofy Technologies FAQ</span>
              <ArrowUpRight size={14} className="text-[var(--text-secondary)] group-hover:text-blue-500" />
            </button>

            <button onClick={() => setActiveTab('messages')} className="w-full bg-white dark:bg-[#252525] border border-gray-200 dark:border-gray-800 rounded-xl p-3 flex items-center justify-between shadow-sm hover:border-gray-300 dark:hover:border-gray-700 transition-colors group">
              <span className="text-xs font-medium text-[var(--text-primary)] group-hover:text-blue-500 transition-colors">Send us a message</span>
              <Send size={14} className="text-[var(--text-secondary)] group-hover:text-blue-500" />
            </button>

            <div className="bg-white dark:bg-[#252525] border border-gray-200 dark:border-gray-800 rounded-xl p-1 shadow-sm mt-4">
              <div className="flex items-center gap-2 px-3 py-2 border-b border-gray-100 dark:border-gray-800">
                <Search size={12} className="text-[var(--text-secondary)]" />
                <input type="text" placeholder="Search for help" className="flex-1 bg-transparent outline-none text-xs text-[var(--text-primary)] placeholder-gray-400" />
              </div>
              <button onClick={() => setActiveTab('support_info')} className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors rounded-b-lg">
                <span className="text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]">How to contact developer</span>
                <ChevronRight size={12} className="text-[var(--text-secondary)]" />
              </button>
            </div>
          </div>
        )}

        {/* MESSAGES TAB */}
        {activeTab === 'messages' && (
          <div className="flex flex-col h-full fade-in space-y-4">
            <div className="bg-white dark:bg-[#252525] border border-gray-200 dark:border-gray-800 rounded-xl p-4 shadow-sm">
                <p className="text-[10px] text-[var(--text-secondary)] mb-4 leading-relaxed">
                    Our technical team usually responds within a few hours. Please provide as much detail as possible.
                </p>
                
                <div className="space-y-3">
                    <div>
                        <label className="text-[10px] font-medium text-[var(--text-primary)] mb-1 block">Phone Number (Optional)</label>
                        <input 
                            type="tel" 
                            value={phoneNumber}
                            onChange={(e) => setPhoneNumber(e.target.value)}
                            placeholder="+233 00 000 0000"
                            className="w-full bg-gray-50 dark:bg-[#1e1e1e] border border-gray-200 dark:border-gray-700 rounded-lg p-2 text-xs text-[var(--text-primary)] outline-none focus:border-blue-500 transition-colors"
                        />
                    </div>
                    <div>
                        <label className="text-[10px] font-medium text-[var(--text-primary)] mb-1 block">How can we help?</label>
                        <textarea 
                            value={messageText}
                            onChange={(e) => setMessageText(e.target.value)}
                            placeholder="Describe your issue or feedback..."
                            className="w-full h-32 bg-gray-50 dark:bg-[#1e1e1e] border border-gray-200 dark:border-gray-700 rounded-lg p-3 text-xs text-[var(--text-primary)] resize-none outline-none focus:border-blue-500 transition-colors"
                        />
                    </div>
                </div>

                <button 
                    onClick={handleSendMessage}
                    disabled={!messageText.trim() || isSending}
                    className="mt-4 w-full bg-[var(--text-primary)] text-[var(--bg-primary)] rounded-lg py-2.5 text-xs font-semibold flex items-center justify-center gap-2 transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                    {isSending ? <Loader2 size={14} className="animate-spin" /> : 'Send Message'} {!isSending && <Send size={12} />}
                </button>
            </div>
          </div>
        )}

        {/* DELOFY TECHNOLOGIES FAQ TAB */}
        {activeTab === 'faq' && (
          <div className="space-y-2 fade-in pb-4">
              {faqs.map((faq, index) => (
                  <div key={index} className="bg-white dark:bg-[#252525] border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden shadow-sm transition-all">
                      <button 
                          onClick={() => setActiveFaq(activeFaq === index ? null : index)}
                          className="w-full text-left px-4 py-3 text-xs font-semibold text-[var(--text-primary)] flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                      >
                          {faq.q}
                          <ChevronDown size={14} className={`text-[var(--text-secondary)] transition-transform duration-200 ${activeFaq === index ? 'rotate-180' : ''}`} />
                      </button>
                      <div className={`px-4 text-[11px] text-[var(--text-secondary)] leading-relaxed overflow-hidden transition-all duration-200 ${activeFaq === index ? 'max-h-40 pb-4 opacity-100' : 'max-h-0 opacity-0'}`}>
                          {faq.a}
                      </div>
                  </div>
              ))}
          </div>
        )}

        {/* SUPPORT INFO TAB */}
        {activeTab === 'support_info' && (
          <div className="fade-in space-y-3">
              <div className="bg-white dark:bg-[#252525] border border-gray-200 dark:border-gray-800 rounded-xl p-4 shadow-sm text-center">
                  <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/20 rounded-full overflow-hidden mx-auto mb-3 border border-blue-100 dark:border-blue-900">
                      <img src="https://github.com/listowel05.png" alt="Developer" className="w-full h-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.parentElement!.innerHTML = '<span class="text-blue-500 font-bold text-lg">L</span>'; }} />
                  </div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-1">Listowel Owusu</h3>
                  <p className="text-[10px] text-[var(--text-secondary)] mb-4">Lead Developer & Architect behind Delofy AI.</p>
                  
                  <div className="space-y-2 text-left">
                      <a href="mailto:support@delofy.com" className="flex items-center gap-3 p-2 bg-gray-50 dark:bg-[#1e1e1e] hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 transition-colors group">
                          <Mail size={14} className="text-[var(--text-secondary)] group-hover:text-blue-500 transition-colors" />
                          <div className="flex flex-col">
                            <span className="text-[9px] text-[var(--text-secondary)] uppercase tracking-wider font-semibold">Official Support</span>
                            <span className="text-xs text-[var(--text-primary)] font-medium">support@delofy.com</span>
                          </div>
                      </a>
                      <a href="mailto:listowelowusu05@gmail.com" className="flex items-center gap-3 p-2 bg-gray-50 dark:bg-[#1e1e1e] hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 transition-colors group">
                          <Mail size={14} className="text-[var(--text-secondary)] group-hover:text-blue-500 transition-colors" />
                          <div className="flex flex-col">
                            <span className="text-[9px] text-[var(--text-secondary)] uppercase tracking-wider font-semibold">Direct Email</span>
                            <span className="text-xs text-[var(--text-primary)] font-medium">listowelowusu05@gmail.com</span>
                          </div>
                      </a>
                      <a href="http://wa.me/233549740598" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-2 bg-gray-50 dark:bg-[#1e1e1e] hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 transition-colors group">
                          <Phone size={14} className="text-[var(--text-secondary)] group-hover:text-green-500 transition-colors" />
                          <div className="flex flex-col">
                            <span className="text-[9px] text-[var(--text-secondary)] uppercase tracking-wider font-semibold">WhatsApp</span>
                            <span className="text-xs text-[var(--text-primary)] font-medium">+233 54 974 0598</span>
                          </div>
                      </a>
                      <a href="https://github.com/listowel05" target="_blank" rel="noopener noreferrer" className="flex items-center justify-between p-2 bg-gray-50 dark:bg-[#1e1e1e] hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 transition-colors group">
                          <span className="text-xs text-[var(--text-primary)] font-medium">GitHub Profile</span>
                          <ArrowUpRight size={14} className="text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]" />
                      </a>
                      <a href="https://www.linkedin.com/in/listowel-owusu-47b905249/" target="_blank" rel="noopener noreferrer" className="flex items-center justify-between p-2 bg-gray-50 dark:bg-[#1e1e1e] hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 transition-colors group">
                          <span className="text-xs text-[var(--text-primary)] font-medium">LinkedIn Network</span>
                          <ArrowUpRight size={14} className="text-[var(--text-secondary)] group-hover:text-blue-500" />
                      </a>
                      <a href="https://listowel.delofy.com/" target="_blank" rel="noopener noreferrer" className="flex items-center justify-between p-2 bg-gray-50 dark:bg-[#1e1e1e] hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 transition-colors group">
                          <span className="text-xs text-[var(--text-primary)] font-medium text-blue-600 dark:text-blue-400">View Portfolio</span>
                          <ArrowUpRight size={14} className="text-blue-500" />
                      </a>
                  </div>
              </div>
          </div>
        )}

        {/* KNOWLEDGE BASE HELP TAB */}
        {activeTab === 'help' && (
          <div className="space-y-1 fade-in">
            <div className="flex items-center gap-2 px-3 py-2.5 bg-white dark:bg-[#252525] border border-gray-200 dark:border-gray-800 rounded-lg shadow-sm mb-4">
              <Search size={14} className="text-[var(--text-secondary)]" />
              <input type="text" placeholder="Search articles..." className="flex-1 bg-transparent outline-none text-xs text-[var(--text-primary)]" />
            </div>
            
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] px-2 pt-2 pb-1">Categories</h4>
            
            <button className="w-full flex items-center justify-between p-2.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors text-left group">
              <div className="flex items-center gap-3">
                  <div className="w-7 h-7 bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 rounded flex items-center justify-center"><BookOpen size={12}/></div>
                  <div>
                    <div className="text-xs font-semibold text-[var(--text-primary)] mb-0.5">Delofy AI Workspace</div>
                    <div className="text-[9px] text-[var(--text-secondary)] line-clamp-1">Projects, Artifacts, and Memory Engine.</div>
                  </div>
              </div>
              <ChevronRight size={12} className="text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]" />
            </button>
            
            <button className="w-full flex items-center justify-between p-2.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors text-left group">
              <div className="flex items-center gap-3">
                  <div className="w-7 h-7 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded flex items-center justify-center"><Code2 size={12}/></div>
                  <div>
                    <div className="text-xs font-semibold text-[var(--text-primary)] mb-0.5">Secure Code Sandbox</div>
                    <div className="text-[9px] text-[var(--text-secondary)] line-clamp-1">Executing containers and downloading files.</div>
                  </div>
              </div>
              <ChevronRight size={12} className="text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]" />
            </button>
            
            <button className="w-full flex items-center justify-between p-2.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors text-left group">
              <div className="flex items-center gap-3">
                  <div className="w-7 h-7 bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 rounded flex items-center justify-center"><CreditCard size={12}/></div>
                  <div>
                    <div className="text-xs font-semibold text-[var(--text-primary)] mb-0.5">Billing & Subscriptions</div>
                    <div className="text-[9px] text-[var(--text-secondary)] line-clamp-1">Manage Pro tier, invoices, and limits.</div>
                  </div>
              </div>
              <ChevronRight size={12} className="text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]" />
            </button>
          </div>
        )}

      </div>

      {/* BOTTOM NAVIGATION */}
      <div className="h-12 bg-white dark:bg-[#1a1a1a] border-t border-gray-200 dark:border-gray-800 flex items-center px-2 flex-shrink-0">
        <button onClick={() => setActiveTab('home')} className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${activeTab === 'home' || activeTab === 'faq' || activeTab === 'support_info' ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}>
          <Home size={16} />
          <span className="text-[9px] font-semibold">Home</span>
        </button>
        <button onClick={() => setActiveTab('messages')} className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${activeTab === 'messages' ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}>
          <MessageSquare size={16} />
          <span className="text-[9px] font-semibold">Messages</span>
        </button>
        <button onClick={() => setActiveTab('help')} className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${activeTab === 'help' ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}>
          <HelpCircle size={16} />
          <span className="text-[9px] font-semibold">Help</span>
        </button>
      </div>

    </div>
  );
};

export default HelpCenter;