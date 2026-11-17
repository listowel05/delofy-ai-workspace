import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Code2, Loader2 } from 'lucide-react';
import api from '../api';

interface Message {
  role: 'user' | 'ai';
  content: string;
}

const SharedChat: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const fetchSharedChat = async () => {
      try {
        const response = await api.get(`/share/${id}`);
        setTitle(response.data.title);
        setMessages(response.data.messages);
      } catch (err) {
        console.error("Failed to load shared chat", err);
        setError(true);
      } finally {
        setLoading(false);
      }
    };
    
    if (id) fetchSharedChat();
  }, [id]);

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-[var(--bg-primary)]">
        <Loader2 className="animate-spin text-blue-500" size={32} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center bg-[var(--bg-primary)] text-[var(--text-primary)]">
        <h1 className="text-2xl font-serif mb-2">Chat not found</h1>
        <p className="text-[var(--text-secondary)] mb-6">This shared link is invalid or has been deleted.</p>
        <Link to="/workspace" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors text-sm">
          Go to Delofy AI
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen w-full overflow-hidden bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Read-Only Header */}
      <header className="h-14 flex items-center justify-between px-6 border-b border-[var(--border-color)] bg-[var(--bg-secondary)] shrink-0 shadow-sm z-20">
        <div className="flex items-center gap-2 font-medium">
          <Code2 size={18} className="text-blue-500" />
          <span className="font-serif tracking-wide text-base">Delofy AI</span>
          <span className="ml-2 px-2 py-0.5 rounded text-[10px] font-bold bg-gray-500/10 text-[var(--text-secondary)] border border-[var(--border-color)] uppercase tracking-wider">
            Shared View
          </span>
        </div>
        <div className="text-sm font-medium truncate max-w-md text-[var(--text-secondary)]">
          {title}
        </div>
        <Link to="/workspace" className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors text-xs font-medium shadow-sm">
          Try Delofy AI
        </Link>
      </header>

      {/* Message Area */}
      <main className="flex-1 overflow-y-auto p-6 flex flex-col z-10 relative">
        <div className="w-full max-w-3xl mx-auto flex flex-col gap-6 pb-12 fade-in mt-4">
          <h1 className="text-3xl font-serif text-[var(--text-primary)] tracking-tight text-center mb-8">{title}</h1>
          
          {messages.map((msg, index) => (
            <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {msg.role === 'ai' && (
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 to-purple-600 flex items-center justify-center flex-shrink-0 mr-3 mt-1 shadow-sm">
                  <Code2 size={14} className="text-white" />
                </div>
              )}
              <div className={`max-w-[85%] rounded-2xl px-5 py-3 shadow-sm ${msg.role === 'user' ? 'bg-gray-200 dark:bg-gray-800 text-[var(--text-primary)] rounded-tr-sm' : 'bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-tl-sm'}`}>
                <div className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
};

export default SharedChat;