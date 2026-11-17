import React, { useState, useRef, useEffect } from 'react';
import { 
  Menu as MenuIcon, Plus, Send, Code2, Settings, 
  User, Moon, Sun, Monitor, Paperclip, BrainCircuit, Library, ChevronDown, 
  LogOut, Globe, CircleHelp, ArrowUpRight, Search, FolderKanban, FileCode2, 
  SlidersHorizontal, Mic, AudioLines, Sparkles, Eraser, Filter, ChevronRight,
  Loader2, Palette, MessageSquare, MoreHorizontal, Edit2, Pin, Share, CheckSquare, Trash2, X, Check, Copy, Download, Maximize2,
  CreditCard, Zap, ShieldCheck, Lock, Paperclip as PaperclipIcon, Clock, RotateCcw, Edit3
} from 'lucide-react';
import { useTheme } from '../hooks/useTheme';
import { Menu, Transition } from '@headlessui/react';
import { useNavigate } from 'react-router-dom';
import api, { baseURL } from '../api'; 
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import HelpCenter from '../components/HelpCenter'; 
import SettingsModal from '../components/SettingsModal';
import CustomizeModal from '../components/CustomizeModal'; 
import DesignSystemModal from '../components/DesignSystemModal'; 

interface Message {
  role: 'user' | 'ai';
  content: string;
  attachment?: string; 
  system_action?: string | null;
}

const AI_THOUGHT_PROCESS = [
  "Analyzing request...",
  "Retrieving project context...",
  "Orchestrating agent workflows...",
  "Synthesizing response...",
  "Finalizing code structure..."
];

const Workspace: React.FC = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(() => window.innerWidth >= 768);
  
  const [activeView, setActiveView] = useState<'chat' | 'projects' | 'project_detail' | 'artifacts'>(() => {
      const savedView = localStorage.getItem('delofy_active_view');
      return (savedView as any) || 'chat';
  });
  
  const [activeProjectId, setActiveProjectId] = useState<number | null>(() => {
      const savedProjectId = localStorage.getItem('delofy_active_project_id');
      return savedProjectId ? parseInt(savedProjectId, 10) : null;
  });

  useEffect(() => {
      localStorage.setItem('delofy_active_view', activeView);
      if (activeProjectId !== null) {
          localStorage.setItem('delofy_active_project_id', activeProjectId.toString());
      } else {
          localStorage.removeItem('delofy_active_project_id');
      }
  }, [activeView, activeProjectId]);

  const [isSearchActive, setIsSearchActive] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [chatFilterStatus, setChatFilterStatus] = useState<'active' | 'archived' | 'all'>('active');
  const [chatSortBy, setChatSortBy] = useState<'last_activity' | 'date_created' | 'name'>('last_activity');
  const [chatGroupBy, setChatGroupBy] = useState<'none' | 'project' | 'date' | 'unread' | 'state' | 'custom'>('none');
  
  const [projects, setProjects] = useState<any[]>([]);
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);
  const [isEditProjectOpen, setIsEditProjectOpen] = useState(false);
  const [isSelectProjectOpen, setIsSelectProjectOpen] = useState(false);
  const [isProjectMemoryOpen, setIsProjectMemoryOpen] = useState(false);
  const [projectToEdit, setProjectToEdit] = useState<any>(null);
  const [chatToMove, setChatToMove] = useState<number | null>(null);
  const [newProjectName, setNewProjectName] = useState('');
  const [projectDescription, setProjectDescription] = useState('');
  const projectContextFileRef = useRef<HTMLInputElement>(null);
  
  const [isProjectSearchActive, setIsProjectSearchActive] = useState(false);
  const [projectSearchQuery, setProjectSearchQuery] = useState('');
  const [projectFilterStatus, setProjectFilterStatus] = useState<'active' | 'archived'>('active');
  
  const [prompt, setPrompt] = useState('');
  const [selectedModel, setSelectedModel] = useState('Delofy Plus 4.0');
  const [selectedSkill, setSelectedSkill] = useState<string | null>(null); 
  const [isListening, setIsListening] = useState(false);
  const [isTempChat, setIsTempChat] = useState(false);
  const [isMemoryEnabled, setIsMemoryEnabled] = useState(true); 
  
  const [greeting, setGreeting] = useState('');
  
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isCustomizeOpen, setIsCustomizeOpen] = useState(false); 
  const [isDesignSystemOpen, setIsDesignSystemOpen] = useState(false); 
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [thoughtIndex, setThoughtIndex] = useState(0);
  const [chatHistory, setChatHistory] = useState<{id: number, title: string, project_id: number | null, is_archived: boolean, is_pinned: boolean, created_at: string}[]>([]);
  const [copiedMessageId, setCopiedMessageId] = useState<number | null>(null);
  const [editingMessageIndex, setEditingMessageIndex] = useState<number | null>(null);
  const [editMessageContent, setEditMessageContent] = useState('');

  const [currentConversationId, setCurrentConversationId] = useState<number | null>(() => {
    const savedId = localStorage.getItem('currentConversationId');
    return savedId ? parseInt(savedId, 10) : null;
  });

  const [uploadedFile, setUploadedFile] = useState<{filename: string, text: string, base64?: string, mimeType?: string} | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [previewOutput, setPreviewOutput] = useState<string | null>(null);
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [isPreviewing, setIsPreviewing] = useState(false);

  const [activeCodePane, setActiveCodePane] = useState<{filename: string, code: string, language: string} | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const [editingChatId, setEditingChatId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [isMultiSelect, setIsMultiSelect] = useState(false);
  const [selectedChats, setSelectedChats] = useState<Set<number>>(new Set());
  
  const [shareModal, setShareModal] = useState<{isOpen: boolean, chatId: number | null, title: string}>({isOpen: false, chatId: null, title: ''});
  const [copySuccess, setCopySuccess] = useState(false);
  
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(() => {
    return localStorage.getItem('delofy_payment_modal_open') === 'true';
  });
  
  const [currency, setCurrency] = useState<'USD' | 'GHS'>(() => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      return tz === 'Africa/Accra' ? 'GHS' : 'USD';
    } catch (e) {
      return 'USD';
    }
  });
  
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [displayAmount, setDisplayAmount] = useState<string>('$0.00');
  const [activeGateway, setActiveGateway] = useState<string>('secure gateway');
  const [isUserLoading, setIsUserLoading] = useState(true);

  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState<any>(null);

  // 1. Smart Chat Spinner Engine (Cycles text every 4 seconds while generating)
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isGenerating) {
      interval = setInterval(() => {
        setThoughtIndex((prev) => 
          prev < AI_THOUGHT_PROCESS.length - 1 ? prev + 1 : prev
        );
      }, 4000); 
    } else {
      setThoughtIndex(0);
    }
    return () => clearInterval(interval);
  }, [isGenerating]);

  const fetchUser = async () => {
    try {
      const res = await api.get('/me');
      setCurrentUser(res.data);
    } catch (error: any) {
      console.error("Failed to fetch user");
      // STRICT ROUTE GUARD: If backend says unauthorized, kick them out.
      localStorage.removeItem('token');
      localStorage.removeItem('currentConversationId');
      navigate('/login');
    } finally {
      setIsUserLoading(false);
    }
  };

  useEffect(() => {
    // STRICT ROUTE GUARD: Check immediately before even trying to fetch
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }
    fetchUser();
  }, [navigate]);

  const { theme, setTheme } = useTheme();
  const recognitionRef = useRef<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatScrollRef = useRef<HTMLElement>(null);

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('currentConversationId');
    localStorage.removeItem('delofy_active_view');
    localStorage.removeItem('delofy_active_project_id');
    navigate('/login');
  };

  useEffect(() => {
    localStorage.setItem('delofy_payment_modal_open', isUpgradeModalOpen.toString());
  }, [isUpgradeModalOpen]);

  useEffect(() => {
    if (!isUpgradeModalOpen) return;
    const fetchData = async () => {
        try {
            const gatewayRes = await api.get('/payment/gateway');
            setActiveGateway(gatewayRes.data.gateway);
        } catch (error) { setActiveGateway('secure gateway'); }

        try {
            const amountRes = await api.get(`/payment/amount?currency=${currency}`);
            const amt = amountRes.data.amount;
            setDisplayAmount(currency === 'GHS' ? `₵${amt}` : `$${amt.toFixed(2)}`);
        } catch (error) { setDisplayAmount(currency === 'GHS' ? '₵0' : '$9.99'); }
    };
    fetchData();
  }, [currency, isUpgradeModalOpen]);

  const fetchHistory = async () => {
      try {
          const response = await api.get('/conversations');
          setChatHistory(response.data);
          return response.data;
      } catch (error) { return []; }
  };

  const handleUpdateConversation = async (id: number, updates: any) => {
      try {
          await api.patch(`/conversations/${id}`, updates);
          fetchHistory(); 
      } catch (error) { console.error("Failed to update conversation", error); }
  };

  const handleUpdateProject = async (id: number, updates: any) => {
      try {
          await api.patch(`/projects/${id}`, updates);
          fetchProjects(); 
      } catch (error) { console.error("Failed to update project", error); }
  };

  const handleDeleteProject = async (id: number) => {
      if(window.confirm("Are you sure you want to delete this project? This will permanently wipe all associated context files.")) {
          try {
              await api.delete(`/projects/${id}`);
              setProjects(prev => prev.filter(p => p.id !== id));
              if (activeProjectId === id) {
                  setActiveProjectId(null);
                  setActiveView('projects');
              }
          } catch(error) { console.error("Failed to delete project"); }
      }
  };
  
  const handleUploadProjectContext = async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (!activeProjectId) {
          alert("Save the project first, then add context files from the Project Dashboard!");
          return;
      }
      const file = e.target.files?.[0];
      if (!file) return;
      const formData = new FormData();
      formData.append("file", file);
      try {
          await api.post(`/projects/${activeProjectId}/files`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
          alert("Context file uploaded securely to project.");
      } catch (error) { alert("Failed to upload context file."); }
  };

  const fetchProjects = async () => {
      try {
          const response = await api.get('/projects');
          setProjects(response.data);
      } catch (error) { console.error("Failed to load projects"); }
  };

  useEffect(() => {
      fetchHistory();
      fetchProjects();
      if (currentConversationId) loadConversation(currentConversationId);
  }, []);

  useEffect(() => {
      if (currentConversationId !== null) {
          localStorage.setItem('currentConversationId', currentConversationId.toString());
      } else {
          localStorage.removeItem('currentConversationId');
      }
  }, [currentConversationId]);

  const loadConversation = async (conversationId: number) => {
      try {
          const response = await api.get(`/conversations/${conversationId}/messages`);
          setMessages(response.data); 
          setCurrentConversationId(conversationId);
          setActiveView('chat');
          if (window.innerWidth < 768) setIsSidebarOpen(false);
      } catch (error) { console.error("Failed to load messages", error); }
  };

  const handleNewChat = () => {
      setCurrentConversationId(null);
      setMessages([]);
      setUploadedFile(null);
      setActiveCodePane(null);
      setSelectedSkill(null);
      setActiveProjectId(null);
      setActiveView('chat');
      if (window.innerWidth < 768) setIsSidebarOpen(false);
  };

  const handleCreateProject = async () => {
      if (!newProjectName.trim()) return;
      try {
          await api.post('/projects', { name: newProjectName, description: projectDescription });
          setNewProjectName('');
          setProjectDescription('');
          setIsCreateProjectOpen(false);
          fetchProjects();
      } catch (error) { console.error("Failed to create project"); }
  };

  const handleDeleteChat = async (id: number, e?: React.MouseEvent) => {
      e?.stopPropagation();
      try {
          await api.delete(`/conversations/${id}`);
          setChatHistory(prev => prev.filter(c => c.id !== id));
          if (currentConversationId === id) {
              setCurrentConversationId(null);
              setMessages([]);
          }
      } catch (error) { console.error("Failed to delete chat", error); }
  };

  const handleRenameSubmit = async (id: number, e?: React.MouseEvent) => {
      e?.stopPropagation();
      if (!editTitle.trim()) { setEditingChatId(null); return; }
      try {
          await api.patch(`/conversations/${id}`, { title: editTitle });
          setChatHistory(prev => prev.map(c => c.id === id ? { ...c, title: editTitle } : c));
          setEditingChatId(null);
      } catch (error) { console.error("Failed to rename chat", error); }
  };

  const toggleSelection = (id: number, e: React.MouseEvent) => {
      e.stopPropagation();
      const newSet = new Set(selectedChats);
      if (newSet.has(id)) newSet.delete(id); else newSet.add(id);
      setSelectedChats(newSet);
  };

  const handleBulkDelete = async () => {
      for (const id of Array.from(selectedChats)) await handleDeleteChat(id);
      setIsMultiSelect(false);
      setSelectedChats(new Set());
  };

  const handleShareClick = (e: React.MouseEvent, chat: {id: number, title: string}) => {
      e.stopPropagation();
      setShareModal({isOpen: true, chatId: chat.id, title: chat.title});
      setCopySuccess(false);
  };

  const copyShareLink = () => {
      const link = `${window.location.origin}/share/${shareModal.chatId}`;
      navigator.clipboard.writeText(link);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
  };

  const copyCodeToClipboard = () => {
      if (!activeCodePane) return;
      navigator.clipboard.writeText(activeCodePane.code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCopyMessage = (content: string, index: number) => {
    navigator.clipboard.writeText(content);
    setCopiedMessageId(index);
    setTimeout(() => setCopiedMessageId(null), 2000);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);
    try {
      const response = await api.post('/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setUploadedFile({ 
          filename: response.data.filename, 
          text: response.data.extracted_text,
          base64: response.data.base64_data,
          mimeType: response.data.mime_type
      });
    } catch (error) { alert("Failed to parse file."); }
  };

  const handleDownloadArtifact = async (filename: string, code: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const ext = (filename.split('.').pop() || 'txt').toLowerCase();

    // 1. Try the backend sandbox
    if (currentConversationId) {
      try {
        const response = await api.post('/download-sandbox',
          { conversation_id: currentConversationId, filename },
          { responseType: 'blob' });
        
        if (response.data.type !== 'application/json') {
          const url = window.URL.createObjectURL(new Blob([response.data]));
          const link = document.createElement('a');
          link.href = url; link.setAttribute('download', filename);
          document.body.appendChild(link); link.click(); link.remove();
          window.URL.revokeObjectURL(url);
          return;
        }
      } catch { /* fall through */ }
    }

    // 2. For binary/exportable formats, use the /export-file endpoint
    if (['pdf', 'docx', 'csv'].includes(ext)) {
      try {
        const response = await api.post('/export-file',
          { filename: filename.replace(/\.[^.]+$/, ''), content: code, format: ext });
        
        const { base64, filename: returnedFilename, mime_type } = response.data;
        
        const byteCharacters = atob(base64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], {type: mime_type});
        
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url; link.setAttribute('download', returnedFilename);
        document.body.appendChild(link); link.click(); link.remove();
        window.URL.revokeObjectURL(url);
        return;
      } catch (err: any) {
        console.error('Export-file failed', err);
        let errorMsg = err.response?.data?.detail || err.message || "Server failed to generate the file.";
        alert(`${errorMsg}. Downloading raw text instead.`);
        
        // Fallback: download as text file instead of corrupt PDF
        const fallbackBlob = new Blob([code], { type: 'text/plain' });
        const fallbackUrl = window.URL.createObjectURL(fallbackBlob);
        const fallbackLink = document.createElement('a');
        fallbackLink.href = fallbackUrl; 
        fallbackLink.setAttribute('download', filename.replace(/\.[^.]+$/, '') + '.txt');
        document.body.appendChild(fallbackLink); 
        fallbackLink.click(); 
        fallbackLink.remove();
        window.URL.revokeObjectURL(fallbackUrl);
        return;
      }
    }

    // 3. Direct blob download for everything else
    const blob = new Blob([code], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.setAttribute('download', filename);
    document.body.appendChild(link); link.click(); link.remove();
    window.URL.revokeObjectURL(url);
  };

  const getLangExt = (lang: string) => {
    const map: Record<string, string> = {
      python: 'py', javascript: 'js', typescript: 'ts', jsx: 'jsx', tsx: 'tsx',
      html: 'html', css: 'css', scss: 'scss', sass: 'sass', less: 'less',
      json: 'json', yaml: 'yaml', yml: 'yml', xml: 'xml', toml: 'toml',
      markdown: 'md', md: 'md', text: 'txt', plaintext: 'txt', plain: 'txt',
      bash: 'sh', shell: 'sh', sh: 'sh', zsh: 'sh', fish: 'sh',
      powershell: 'ps1', ps1: 'ps1', bat: 'bat', cmd: 'bat',
      sql: 'sql', graphql: 'graphql', gql: 'graphql', proto: 'proto',
      go: 'go', rust: 'rs', java: 'java', kotlin: 'kt', swift: 'swift',
      ruby: 'rb', php: 'php', c: 'c', cpp: 'cpp', 'c++': 'cpp', cs: 'cs', csharp: 'cs',
      dart: 'dart', lua: 'lua', r: 'r', scala: 'scala', clojure: 'clj',
      elixir: 'exs', erlang: 'erl', haskell: 'hs', ocaml: 'ml', fsharp: 'fs',
      vue: 'vue', svelte: 'svelte', astro: 'astro', dockerfile: 'dockerfile',
      makefile: 'makefile', diff: 'diff', patch: 'patch', log: 'log',
    };
    return map[lang.toLowerCase()] || lang.toLowerCase().replace(/[^a-z0-9]/g, '') || 'txt';
  };

  const parseMessageContent = (content: string) => {
    const blocks = [];
    const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;
    let lastIndex = 0, match;
    while ((match = codeBlockRegex.exec(content)) !== null) {
      if (match.index > lastIndex) blocks.push({ type: 'text', content: content.substring(lastIndex, match.index) });
      const language = (match[1] || 'text').toLowerCase();
      const code = match[2];
      const precedingText = content.substring(Math.max(0, match.index - 200), match.index);

      const candidates = precedingText.match(/\b([a-zA-Z_][\w\-.]*\.(?:[a-zA-Z][a-zA-Z0-9]{0,9}))\b/g);
      const detectedFilename = candidates ? candidates[candidates.length - 1] : null;

      if (['bash', 'sh', 'shell', 'console', 'zsh', 'terminal', 'powershell'].includes(language) && !detectedFilename) {
          blocks.push({ type: 'text', content: `\`\`\`${language}\n${code}\n\`\`\`` });
      } else {
          const filename = detectedFilename || `code.${getLangExt(language)}`;
          blocks.push({ type: 'code', language, code, filename });
      }
      lastIndex = match.index + match[0].length;
    }
    if (lastIndex < content.length) blocks.push({ type: 'text', content: content.substring(lastIndex) });
    if (blocks.length === 0) return [{ type: 'text', content }];
    return blocks;
  };

  const getExtractedArtifacts = () => {
      const extracted: any[] = [];
      messages.forEach((msg) => {
          if (msg.role === 'ai') {
              const blocks = parseMessageContent(msg.content);
              blocks.forEach(block => {
                  if (block.type === 'code') extracted.push(block);
              });
          }
      });
      return extracted;
  };

  const buildVisualWebPreview = (artifacts: any[], targetBlock?: {filename: string, code: string, language: string}) => {
      const cssBlocks = artifacts.filter(a => (a.filename.split('.').pop() || '').toLowerCase() === 'css');
      const combinedCss = cssBlocks.map(c => c.code).join('\n');

      const targetExt = targetBlock ? (targetBlock.filename.split('.').pop() || '').toLowerCase() : '';
      const htmlBlock = targetExt === 'html'
          ? targetBlock
          : [...artifacts].reverse().find(a => (a.filename.split('.').pop() || '').toLowerCase() === 'html');

      const configNames = ['vite.config.js', 'vite.config.ts', 'tailwind.config.js', 'tailwind.config.ts', 'postcss.config.js', 'webpack.config.js', 'package.json', 'tsconfig.json'];
      const reactBlocks = artifacts.filter(a => {
          const ext = (a.filename.split('.').pop() || '').toLowerCase();
          const name = a.filename.toLowerCase().split('/').pop() || '';
          if (configNames.includes(name)) return false;
          return ['jsx', 'tsx'].includes(ext) || (['js', 'ts'].includes(ext) && (a.code.includes('from \'react\'') || a.code.includes('from "react"') || a.code.includes('ReactDOM') || a.code.includes('createRoot')));
      });

      const isBoilerplateHtml = (code: string) =>
          /<script[^>]+src=/i.test(code) && /id=['"](root|app)['"]/i.test(code);

      if (htmlBlock && (targetExt === 'html' || reactBlocks.length === 0) && !isBoilerplateHtml(htmlBlock.code)) {
          let htmlContent = htmlBlock.code;
          if (combinedCss && !htmlContent.includes(combinedCss)) {
              htmlContent = htmlContent.includes('</head>')
                  ? htmlContent.replace('</head>', `<style>${combinedCss}</style></head>`)
                  : `<style>${combinedCss}</style>\n${htmlContent}`;
          }
          return htmlContent;
      }

      const entryBoilerplateNames = ['main.jsx', 'main.tsx', 'index.jsx', 'index.tsx', 'main.js', 'main.ts', 'index.js', 'index.ts'];
      const nonEntryReactBlocks = reactBlocks.filter(b => {
          const baseName = (b.filename.toLowerCase().split('/').pop() || '');
          const isJustMount = entryBoilerplateNames.includes(baseName) && (b.code.includes('createRoot') || b.code.includes('ReactDOM.render'));
          return !isJustMount;
      });

      let blocksToCompile: any[] = [];
      if (targetBlock && ['jsx', 'tsx', 'js', 'ts'].includes(targetExt) && !configNames.includes(targetBlock.filename.toLowerCase())) {
          const hasLocalImports = /from\s+['"]\.\.?\/[^'"]+['"]/.test(targetBlock.code);
          if (!hasLocalImports) {
              blocksToCompile = [targetBlock];
          } else {
              const others = nonEntryReactBlocks.filter(b => b.filename !== targetBlock.filename);
              blocksToCompile = [...others, targetBlock];
          }
      } else if (nonEntryReactBlocks.length > 0) {
          const lastBlock = nonEntryReactBlocks[nonEntryReactBlocks.length - 1];
          const hasLocalImports = /from\s+['"]\.\.?\/[^'"]+['"]/.test(lastBlock.code);
          blocksToCompile = hasLocalImports ? nonEntryReactBlocks : [lastBlock];
      } else if (reactBlocks.length > 0) {
          blocksToCompile = [reactBlocks[reactBlocks.length - 1]];
      }

      if (blocksToCompile.length === 0 && htmlBlock) {
          return htmlBlock.code;
      }

      const externalImports = new Set<string>();

      const processedBodies = blocksToCompile.map(b => {
          let code = b.code;

          // Extract and rewrite external npm package imports to esm.sh
          code = code.replace(/^\s*import\s+([\s\S]*?)\s+from\s+['"]([^'"]+)['"]\s*;?\s*$/gm, (_match: string, specifiers: string, pkg: string) => {
              const trimmedPkg = pkg.trim();
              if (trimmedPkg === 'react' || trimmedPkg.startsWith('react/') || trimmedPkg === 'react-dom' || trimmedPkg.startsWith('react-dom/')) {
                  return '';
              }
              if (trimmedPkg.startsWith('.') || trimmedPkg.startsWith('/')) {
                  return '';
              }
              if (trimmedPkg.endsWith('.css') || trimmedPkg.endsWith('.scss') || trimmedPkg.endsWith('.sass')) {
                  return '';
              }
              const cleanSpec = specifiers.replace(/\s+/g, ' ').trim();
              externalImports.add(`import ${cleanSpec} from 'https://esm.sh/${trimmedPkg}?deps=react@18.2.0,react-dom@18.2.0';`);
              return '';
          });

          // Remove side-effect imports (e.g. import './App.css')
          code = code.replace(/^\s*import\s+['"][^'"]+['"]\s*;?\s*$/gm, '');

          // Capture exported or top-level component names for automatic mounting
          const defaultFuncMatch = code.match(/export\s+default\s+function\s+([A-Z]\w*)/);
          if (defaultFuncMatch) {
              const compName = defaultFuncMatch[1];
              code = code.replace(/export\s+default\s+function\s+([A-Z]\w*)/, 'function $1');
              code += `\nwindow.__DelofyMainComponent = ${compName};\n`;
          }

          const defaultClassMatch = code.match(/export\s+default\s+class\s+([A-Z]\w*)/);
          if (defaultClassMatch) {
              const compName = defaultClassMatch[1];
              code = code.replace(/export\s+default\s+class\s+([A-Z]\w*)/, 'class $1');
              code += `\nwindow.__DelofyMainComponent = ${compName};\n`;
          }

          const defaultIdentMatch = code.match(/export\s+default\s+([A-Z]\w*)\s*;?/);
          if (defaultIdentMatch) {
              const compName = defaultIdentMatch[1];
              code = code.replace(/export\s+default\s+([A-Z]\w*)\s*;?/, `window.__DelofyMainComponent = ${compName};`);
          }

          code = code.replace(/export\s+default\s+/g, 'window.__DelofyMainComponent = ');

          const namedFuncMatches = [...code.matchAll(/export\s+function\s+([A-Z]\w*)/g)];
          namedFuncMatches.forEach(m => {
              code += `\nif (!window.__DelofyFallbackComponent) window.__DelofyFallbackComponent = ${m[1]};\n`;
          });

          const namedConstMatches = [...code.matchAll(/export\s+const\s+([A-Z]\w*)\s*=/g)];
          namedConstMatches.forEach(m => {
              code += `\nif (!window.__DelofyFallbackComponent) window.__DelofyFallbackComponent = ${m[1]};\n`;
          });

          code = code.replace(/export\s+(const|let|var|function|class)\s+/g, '$1 ');
          code = code.replace(/export\s*\{[^}]*\}\s*;?/g, '');

          // Fallback detection for components declared without export keywords
          const allCompDecls = [...code.matchAll(/(?:function\s+([A-Z]\w*)\s*\(|const\s+([A-Z]\w*)\s*=\s*(?:\([^)]*\)|[a-zA-Z_$]\w*)\s*=>)/g)];
          if (allCompDecls.length > 0) {
              const lastMatch = allCompDecls[allCompDecls.length - 1];
              const inferredName = lastMatch[1] || lastMatch[2];
              if (inferredName) {
                  code += `\nif (!window.__DelofyFallbackComponent && typeof ${inferredName} === 'function') window.__DelofyFallbackComponent = ${inferredName};\n`;
              }
          }

          return `// --- ${b.filename} ---\n${code}`;
      }).join('\n\n');

      const fullModuleSource = `
import React, * as ReactNamed from 'https://esm.sh/react@18.2.0';
import ReactDOM from 'https://esm.sh/react-dom@18.2.0';
import { createRoot } from 'https://esm.sh/react-dom@18.2.0/client';
${Array.from(externalImports).join('\n')}

window.React = React;
window.ReactDOM = ReactDOM;
const { useState, useEffect, useRef, useMemo, useCallback, useReducer, useContext, createContext, Fragment, Component, memo, forwardRef, useLayoutEffect, useId, Suspense, lazy } = React;

${processedBodies}

class __DelofyErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return React.createElement('div', { style: { padding: '24px', color: '#ef4444', fontFamily: 'monospace', fontSize: '13px', whiteSpace: 'pre-wrap' } },
        'Runtime Render Error:\\n' + (this.state.error.stack || this.state.error.message || String(this.state.error))
      );
    }
    return this.props.children;
  }
}

const rootEl = document.getElementById('root');
if (rootEl && !rootEl.hasAttribute('data-mounted')) {
  const RootComp = window.__DelofyMainComponent
    || window.__DelofyFallbackComponent
    || (typeof App !== 'undefined' ? App : null)
    || (typeof Dashboard !== 'undefined' ? Dashboard : null)
    || (typeof Home !== 'undefined' ? Home : null);
  if (RootComp) {
    rootEl.setAttribute('data-mounted', 'true');
    createRoot(rootEl).render(React.createElement(__DelofyErrorBoundary, null, React.createElement(RootComp)));
  }
}
`;

      const safeSourceJson = JSON.stringify(fullModuleSource).replace(/<\/script/gi, '<\\/script');

      return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
  <style>
    html, body, #root { min-height: 100vh; width: 100%; margin: 0; font-family: system-ui, -apple-system, sans-serif; }
    ${combinedCss}
  </style>
</head>
<body>
  <div id="root"></div>
  <script type="module">
    const showPreviewError = (title, err) => {
      const rootEl = document.getElementById('root');
      if (rootEl) {
        rootEl.innerHTML = '<div style="padding:24px;color:#ef4444;font-family:monospace;font-size:13px;white-space:pre-wrap;"><strong>' + title + '</strong>\\n\\n' + (err?.stack || err?.message || String(err)) + '</div>';
      }
    };

    window.addEventListener('error', (e) => {
      if (e.error) showPreviewError('Preview Error:', e.error);
    });

    try {
      const rawSource = ${safeSourceJson};
      const compiled = window.Babel.transform(rawSource, {
        presets: ['react', 'typescript'],
        filename: 'preview.tsx'
      }).code;
      const blob = new Blob([compiled], { type: 'text/javascript' });
      const moduleUrl = URL.createObjectURL(blob);
      await import(moduleUrl);
    } catch (err) {
      showPreviewError('Preview Compilation / Import Error:', err);
    }
  </script>
</body>
</html>`;
  };

  const handleRunPreview = async (targetBlock?: {filename: string, code: string, language: string}) => {
      const effectiveBlock = targetBlock || activeCodePane || undefined;
      const artifacts = getExtractedArtifacts();
      const targetExt = effectiveBlock ? (effectiveBlock.filename.split('.').pop() || '').toLowerCase() : '';
      const nonRunnableConfigs = ['package.json', 'tsconfig.json', 'vite.config.js', 'vite.config.ts', 'tailwind.config.js', 'postcss.config.js', 'webpack.config.js'];

      const isTargetWeb = effectiveBlock
          ? (['html', 'jsx', 'tsx', 'css'].includes(targetExt) || nonRunnableConfigs.includes(effectiveBlock.filename.toLowerCase()))
          : artifacts.some(a => ['html', 'jsx', 'tsx'].includes((a.filename.split('.').pop() || '').toLowerCase()));

      if (isTargetWeb) {
          const compiledHtml = buildVisualWebPreview(artifacts, effectiveBlock);
          setPreviewOutput(null);
          setPreviewHtml(compiledHtml);
          return;
      }

      if (!currentConversationId) return;
      setPreviewHtml(null);
      setIsPreviewing(true);
      setPreviewOutput("Spinning up secure execution environment...\nExecuting code...");
      try {
          const response = await api.post('/preview', { conversation_id: currentConversationId });
          setPreviewOutput(response.data.output);
      } catch (error) { setPreviewOutput("Failed to connect to the execution engine."); } finally { setIsPreviewing(false); }
  };

  const handleUpgradePro = async () => {
      setIsProcessingPayment(true);
      try {
          const response = await api.post('/payment/initialize', { currency });
          window.location.href = response.data.checkout_url;
      } catch (error: any) {
          alert(error.response?.data?.detail || "Failed to initialize payment."); setIsProcessingPayment(false);
      }
  };

  useEffect(() => {
    const getDynamicGreeting = () => {
      const hour = new Date().getHours();
      const name = currentUser?.first_name ? currentUser.first_name : '';
      const nameStr = name ? `, ${name}` : '';
      return hour >= 22 || hour < 4 ? `Hello${nameStr}, night owl. It's a late-night jam session.` :
             hour >= 4 && hour < 12 ? `Good morning${nameStr}! What are we building today?` :
             hour >= 12 && hour < 17 ? `Good afternoon${nameStr}! Let's keep the momentum going.` :
             `Good evening${nameStr}! Ready for a coding session?`;
    };
    if(currentUser !== null) setGreeting(getDynamicGreeting());
  }, [currentUser]);

  // Scroll ONLY the chat list to the bottom. scrollIntoView() scrolls every
  // scrollable ancestor too, which on iOS shoves the whole app (header + the
  // top of the chat) off-screen.
  useEffect(() => {
    const el = chatScrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages, isGenerating]);

  // MOBILE VIEWPORT FIX
  // iOS keeps the layout viewport at full height when the keyboard opens and
  // pans the page instead, which hides the header / previous messages and
  // clips the input behind browser toolbars (100vh includes the toolbar area).
  // Track the *visual* viewport and size/position the app to exactly that.
  useEffect(() => {
    const vv = window.visualViewport;
    const docEl = document.documentElement;
    const body = document.body;

    const apply = () => {
      // Skip while the user is pinch-zooming so the app doesn't resize.
      if (vv && vv.scale > 1.01) return;
      const height = vv ? vv.height : window.innerHeight;
      const top = vv ? vv.offsetTop : 0;
      docEl.style.setProperty('--app-h', `${height}px`);
      docEl.style.setProperty('--app-top', `${top}px`);
      // Undo any page scroll iOS applied to reveal the focused input.
      if (window.scrollX !== 0 || window.scrollY !== 0) window.scrollTo(0, 0);
    };

    // The app manages its own scrolling; the page itself must never scroll.
    const prev = {
      htmlOverflow: docEl.style.overflow,
      bodyOverflow: body.style.overflow,
      bodyOverscroll: body.style.overscrollBehavior,
    };
    docEl.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    body.style.overscrollBehavior = 'none';

    apply();
    vv?.addEventListener('resize', apply);
    vv?.addEventListener('scroll', apply);
    window.addEventListener('resize', apply);
    window.addEventListener('orientationchange', apply);

    return () => {
      vv?.removeEventListener('resize', apply);
      vv?.removeEventListener('scroll', apply);
      window.removeEventListener('resize', apply);
      window.removeEventListener('orientationchange', apply);
      docEl.style.removeProperty('--app-h');
      docEl.style.removeProperty('--app-top');
      docEl.style.overflow = prev.htmlOverflow;
      body.style.overflow = prev.bodyOverflow;
      body.style.overscrollBehavior = prev.bodyOverscroll;
    };
  }, []);

  const handleRegenerate = (aiIndex: number) => {
      if (isGenerating) return;
      const userIndex = aiIndex - 1;
      if (userIndex >= 0 && messages[userIndex].role === 'user') {
          const originalPrompt = messages[userIndex].content;
          setMessages(prev => prev.slice(0, userIndex));
          handleSend(originalPrompt);
      }
  };

  const handleSend = async (overridePrompt?: string, bypassPause: boolean = false, forceNew: boolean = false) => {
    const promptToSend = overridePrompt || prompt.trim();
    if ((!promptToSend && !uploadedFile) || isGenerating) return;

    let displayPrompt = promptToSend;
    let backendPrompt = promptToSend;
    let fileAttachment = undefined;

    if (uploadedFile) {
      displayPrompt = promptToSend.trim() ? promptToSend : "Analyze the attached file.";
      backendPrompt = `[Attached File: ${uploadedFile.filename}]\n\`\`\`\n${uploadedFile.text}\n\`\`\`\n\nUser Question: ${promptToSend || "Analyze this file."}`;
      fileAttachment = uploadedFile.filename;
    }

    setPrompt('');
    setUploadedFile(null);
    
    if (forceNew) {
        setMessages([{ role: 'user', content: displayPrompt, attachment: fileAttachment }]);
    } else {
        setMessages(prev => [...prev, { role: 'user', content: displayPrompt, attachment: fileAttachment }]);
    }
    
    setIsGenerating(true);
    setActiveCodePane(null); 
    
    if (activeView === 'project_detail') {
        setActiveView('chat');
    }

    try {
      const targetConvoId = forceNew ? null : currentConversationId;
      const payload: any = {
          prompt: backendPrompt,
          model_name: selectedModel,
          is_temp_chat: isTempChat || !isMemoryEnabled,
          conversation_id: targetConvoId,
          project_id: activeProjectId, 
          bypass_soft_pause: bypassPause,
          skill_name: selectedSkill
      };

      if (uploadedFile && uploadedFile.base64) {
          payload.image_base64 = uploadedFile.base64;
          payload.mime_type = uploadedFile.mimeType;
      }

      const response = await api.post('/chat', payload);
      setMessages(prev => [...prev, { role: 'ai', content: response.data.reply, system_action: response.data.system_action }]);
      
      if (!targetConvoId && isMemoryEnabled && !isTempChat) {
          const updatedHistory = await fetchHistory();
          if (response.data.conversation_id) setCurrentConversationId(response.data.conversation_id);
          else if (updatedHistory.length > 0) setCurrentConversationId(updatedHistory[0].id);
      }
    } catch (error: any) {
      const errorMsg = error.response?.data?.detail || "System Error: Unable to connect to the backend gateway.";
      setMessages(prev => [...prev, { role: 'ai', content: `[System Notification]: ${errorMsg}` }]);
    } finally { setIsGenerating(false); }
  };

  const handleUnlockSoftPause = () => {
      let lastUserMsg = '';
      for (let i = messages.length - 1; i >= 0; i--) {
          if (messages[i].role === 'user') {
              lastUserMsg = messages[i].content;
              break;
          }
      }
      setMessages(prev => prev.slice(0, -1));
      handleSend(lastUserMsg, true);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleVoiceTyping = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) { alert('Voice not supported.'); return; }
    if (isListening) { recognitionRef.current?.stop(); setIsListening(false); return; }
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    recognitionRef.current = new SpeechRecognition();
    recognitionRef.current.continuous = false; recognitionRef.current.interimResults = true;
    recognitionRef.current.onstart = () => setIsListening(true);
    recognitionRef.current.onresult = (event: any) => {
      let finalTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) finalTranscript += event.results[i][0].transcript;
      }
      if (finalTranscript) setPrompt((prev) => prev + (prev ? ' ' : '') + finalTranscript);
    };
    recognitionRef.current.onerror = () => setIsListening(false);
    recognitionRef.current.onend = () => setIsListening(false);
    recognitionRef.current.start();
  };

  const filteredHistory = chatHistory
    .filter(c => {
        if (activeProjectId && c.project_id !== activeProjectId) return false;
        if (searchQuery && !c.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
        if (chatFilterStatus === 'active' && c.is_archived) return false;
        if (chatFilterStatus === 'archived' && !c.is_archived) return false;
        return true;
    })
    .sort((a, b) => {
        if (chatSortBy === 'name') return a.title.localeCompare(b.title);
        if (chatSortBy === 'date_created') return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        return 0; 
    });

  const isProUser = currentUser
    ? (currentUser.is_pro === true
        || (currentUser.pro_expires_at && new Date(currentUser.pro_expires_at) > new Date()))
    : false;
  const userDisplayName =
    currentUser?.first_name
    || currentUser?.email?.split('@')[0]
    || 'User';
  const userEmail = currentUser?.email || '';

  return (
    <div
      className="fixed left-0 flex w-full overflow-hidden bg-[var(--bg-primary)] text-[var(--text-primary)] text-sm transition-colors duration-300"
      style={{ top: 'var(--app-top, 0px)', height: 'var(--app-h, 100dvh)' }}
    >
      
      {/* MOBILE OVERLAY */}
      {isSidebarOpen && (
        <div className="fixed inset-0 bg-black/40 z-[100] md:hidden" onClick={() => setIsSidebarOpen(false)} />
      )}

      {/* RESPONSIVE SIDEBAR */}
      <div className={`${isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:w-0 md:translate-x-0 md:overflow-hidden'} fixed md:relative z-[150] md:z-50 w-[260px] h-full flex-shrink-0 transition-all duration-300 ease-in-out bg-[var(--bg-secondary)] border-r border-[var(--border-color)] flex flex-col ${isSidebarOpen ? 'overflow-visible' : 'overflow-hidden'}`}>
        
        {isSearchActive ? (
          <div className="h-12 px-3 flex items-center w-[260px] gap-2 bg-[var(--bg-secondary)] border-b border-[var(--border-color)] fade-in">
             <Search size={14} className="text-[var(--text-secondary)]" />
             <input
               type="text"
               autoFocus
               value={searchQuery}
               onChange={(e) => setSearchQuery(e.target.value)}
               placeholder="Search chats & projects..."
               className="flex-1 bg-transparent text-base md:text-xs text-[var(--text-primary)] outline-none"
             />
             <button onClick={() => { setIsSearchActive(false); setSearchQuery(''); }} className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-gray-500/10 rounded transition-colors"><X size={14}/></button>
          </div>
        ) : (
          <div className="h-12 px-3 flex items-center justify-between w-[260px]">
            <div className="flex items-center gap-2 font-medium">
              <img src={theme === 'dark' ? '/logo darkmode.png' : '/logo whitemode.png'} alt="Delofy AI" className="h-5 object-contain" onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.parentElement!.innerHTML = '<span class="font-serif tracking-wide text-sm font-bold text-[var(--text-primary)]">Delofy AI</span>'; }} />
            </div>
            <div className="flex items-center gap-1 text-[var(--text-secondary)]">
              <button onClick={() => setIsSearchActive(true)} className="p-1.5 hover:text-[var(--text-primary)] hover:bg-gray-500/10 rounded-full transition-colors"><Search size={14} /></button>
            </div>
          </div>
        )}

        <div className="px-2 py-2 w-[260px] space-y-0.5 mt-1">
          <button onClick={handleNewChat} className="w-full flex items-center gap-2 px-2 py-1.5 text-[var(--text-primary)] rounded-md transition-all duration-200 text-xs font-medium hover:bg-gray-200 dark:hover:bg-gray-800 hover:shadow-sm"><MessageSquare size={14} /> <span>New Chat</span></button>
          <button onClick={() => { setActiveProjectId(null); setActiveView('projects'); if (window.innerWidth < 768) setIsSidebarOpen(false); }} className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md transition-all duration-200 text-xs hover:bg-gray-200 dark:hover:bg-gray-800 hover:shadow-sm ${activeView === 'projects' || activeView === 'project_detail' ? 'bg-gray-500/10 text-[var(--text-primary)] font-medium' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}><FolderKanban size={14} /> <span>Projects</span></button>
          <button onClick={() => { setActiveView('artifacts'); if (window.innerWidth < 768) setIsSidebarOpen(false); }} className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md transition-all duration-200 text-xs hover:bg-gray-200 dark:hover:bg-gray-800 hover:shadow-sm ${activeView === 'artifacts' ? 'bg-gray-500/10 text-[var(--text-primary)] font-medium' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}><FileCode2 size={14} /> <span>Artifacts</span></button>
          <button onClick={() => setIsCustomizeOpen(true)} className="w-full flex items-center gap-2 px-2 py-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-md transition-all duration-200 text-xs hover:bg-gray-200 dark:hover:bg-gray-800 hover:shadow-sm"><SlidersHorizontal size={14} /> <span>Customize</span></button>
        </div>

        <div className="w-[260px] mt-2 flex flex-col flex-1 relative">
          
          {isMultiSelect ? (
            <div className="flex items-center justify-between px-3 mb-1 py-1 bg-blue-50/50 dark:bg-blue-900/20 rounded-md mx-2">
                <span className="text-[10px] font-medium text-blue-600 dark:text-blue-400">{selectedChats.size} selected</span>
                <div className="flex items-center gap-1">
                    <button onClick={() => {
                        if (selectedChats.size === filteredHistory.length) setSelectedChats(new Set());
                        else setSelectedChats(new Set(filteredHistory.map(c => c.id)));
                    }} className="p-1 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors text-[10px] font-semibold">
                        {selectedChats.size === filteredHistory.length ? 'Deselect All' : 'Select All'}
                    </button>
                    <button onClick={handleBulkDelete} disabled={selectedChats.size === 0} className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors disabled:opacity-30"><Trash2 size={12}/></button>
                    <button onClick={() => { setIsMultiSelect(false); setSelectedChats(new Set()); }} className="p-1 text-[var(--text-secondary)] hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-colors"><X size={12}/></button>
                </div>
            </div>
          ) : (
            <div className="flex items-center justify-between px-3 mb-1 z-50">
              <span className="text-[11px] font-semibold text-[var(--text-primary)] px-1.5 py-1">
                {activeProjectId ? 'Project Chats' : 'Recents'}
              </span>
              
              <Menu as="div" className="relative z-[9999]">
                <Menu.Button className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-gray-500/10 rounded-md transition-colors outline-none"><Filter size={12} /></Menu.Button>
                <Transition enter="transition duration-100 ease-out" enterFrom="transform scale-95 opacity-0" enterTo="transform scale-100 opacity-100" leave="transition duration-75 ease-out" leaveFrom="transform scale-100 opacity-100" leaveTo="transform scale-95 opacity-0">
                  <Menu.Items className="absolute left-4 sm:left-full top-full sm:top-0 mt-2 sm:mt-0 sm:ml-2 w-48 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] shadow-2xl p-1 focus:outline-none flex flex-col gap-0.5 z-[10000]">
                    
                    <Menu.Item>{({ active }) => (<button onClick={() => setIsMultiSelect(true)} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-primary)] group flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-[10px] transition-colors`}><CheckSquare size={12} /> Bulk Manage</button>)}</Menu.Item>
                    <div className="border-t border-[var(--border-color)] my-1"></div>
                    
                    <div className="relative group/status w-full">
                      <div className="w-full flex items-center justify-between rounded-md px-2 py-1.5 text-xs transition-colors text-[var(--text-primary)] hover:bg-gray-500/5 cursor-pointer">
                        <span>Status</span>
                        <span className="text-[var(--text-secondary)] flex items-center gap-1 capitalize">{chatFilterStatus} <ChevronRight size={12}/></span>
                      </div>
                      <div className="absolute right-0 sm:right-auto sm:left-[95%] top-full sm:top-0 mt-1 sm:mt-0 w-32 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] shadow-2xl p-1 opacity-0 invisible group-hover/status:opacity-100 group-hover/status:visible transition-all duration-200 z-[10000]">
                         <Menu.Item>{({ active }) => <button onClick={(e) => { e.preventDefault(); setChatFilterStatus('active'); }} className={`w-full flex items-center justify-between px-2 py-1.5 text-xs rounded-md text-[var(--text-primary)] ${active ? 'bg-gray-500/5' : 'hover:bg-gray-500/5'}`}>Active {chatFilterStatus === 'active' && <Check size={12} className="text-blue-500"/>}</button>}</Menu.Item>
                         <Menu.Item>{({ active }) => <button onClick={(e) => { e.preventDefault(); setChatFilterStatus('archived'); }} className={`w-full flex items-center justify-between px-2 py-1.5 text-xs rounded-md text-[var(--text-primary)] ${active ? 'bg-gray-500/5' : 'hover:bg-gray-500/5'}`}>Archived {chatFilterStatus === 'archived' && <Check size={12} className="text-blue-500"/>}</button>}</Menu.Item>
                         <Menu.Item>{({ active }) => <button onClick={(e) => { e.preventDefault(); setChatFilterStatus('all'); }} className={`w-full flex items-center justify-between px-2 py-1.5 text-xs rounded-md text-[var(--text-primary)] ${active ? 'bg-gray-500/5' : 'hover:bg-gray-500/5'}`}>All {chatFilterStatus === 'all' && <Check size={12} className="text-blue-500"/>}</button>}</Menu.Item>
                      </div>
                    </div>
                    <div className="border-t border-[var(--border-color)] my-0.5 mx-2"></div>
                    
                    <div className="relative group/groupby w-full">
                      <div className="w-full flex items-center justify-between rounded-md px-2 py-1.5 text-xs transition-colors text-[var(--text-primary)] hover:bg-gray-500/5 cursor-pointer">
                        <span>Group by</span>
                        <span className="text-[var(--text-secondary)] flex items-center gap-1 capitalize">{chatGroupBy} <ChevronRight size={12}/></span>
                      </div>
                      <div className="absolute right-0 sm:right-auto sm:left-[95%] top-full sm:top-0 mt-1 sm:mt-0 w-36 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] shadow-2xl p-1 opacity-0 invisible group-hover/groupby:opacity-100 group-hover/groupby:visible transition-all duration-200 z-[10000]">
                         {['date', 'unread', 'state', 'custom', 'none'].map(opt => (
                             <Menu.Item key={opt}>{({ active }) => <button onClick={(e) => { e.preventDefault(); setChatGroupBy(opt as any); }} className={`w-full flex items-center justify-between px-2 py-1.5 text-xs rounded-md capitalize text-[var(--text-primary)] ${active ? 'bg-gray-500/5' : 'hover:bg-gray-500/5'}`}>{opt} {chatGroupBy === opt && <Check size={12} className="text-blue-500"/>}</button>}</Menu.Item>
                         ))}
                      </div>
                    </div>
                    <div className="border-t border-[var(--border-color)] my-0.5 mx-2"></div>
                    
                    <div className="relative group/sortby w-full">
                      <div className="w-full flex items-center justify-between rounded-md px-2 py-1.5 text-xs transition-colors text-[var(--text-primary)] hover:bg-gray-500/5 cursor-pointer">
                        <span>Sort by</span>
                        <span className="text-[var(--text-secondary)] flex items-center gap-1 capitalize">{chatSortBy.replace('_', ' ')} <ChevronRight size={12}/></span>
                      </div>
                      <div className="absolute right-0 sm:right-auto sm:left-[95%] top-full sm:top-0 mt-1 sm:mt-0 w-36 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] shadow-2xl p-1 opacity-0 invisible group-hover/sortby:opacity-100 group-hover/sortby:visible transition-all duration-200 z-[10000]">
                         <Menu.Item>{({ active }) => <button onClick={(e) => { e.preventDefault(); setChatSortBy('name'); }} className={`w-full flex items-center justify-between px-2 py-1.5 text-xs rounded-md text-[var(--text-primary)] ${active ? 'bg-gray-500/5' : 'hover:bg-gray-500/5'}`}>Name {chatSortBy === 'name' && <Check size={12} className="text-blue-500"/>}</button>}</Menu.Item>
                         <Menu.Item>{({ active }) => <button onClick={(e) => { e.preventDefault(); setChatSortBy('date_created'); }} className={`w-full flex items-center justify-between px-2 py-1.5 text-xs rounded-md text-[var(--text-primary)] ${active ? 'bg-gray-500/5' : 'hover:bg-gray-500/5'}`}>Date created {chatSortBy === 'date_created' && <Check size={12} className="text-blue-500"/>}</button>}</Menu.Item>
                         <Menu.Item>{({ active }) => <button onClick={(e) => { e.preventDefault(); setChatSortBy('last_activity'); }} className={`w-full flex items-center justify-between px-2 py-1.5 text-xs rounded-md text-[var(--text-primary)] ${active ? 'bg-gray-500/5' : 'hover:bg-gray-500/5'}`}>Last activity {chatSortBy === 'last_activity' && <Check size={12} className="text-blue-500"/>}</button>}</Menu.Item>
                      </div>
                    </div>
                  </Menu.Items>
                </Transition>
              </Menu>
            </div>
          )}
          
          <ul className="space-y-0.5 px-2 overflow-y-auto flex-1 pb-2 custom-scrollbar">
            {filteredHistory.length === 0 ? (
                <div className="text-[10px] text-[var(--text-secondary)] px-2 py-1">No recent chats</div>
            ) : (
                filteredHistory.map((chat) => (
                    <li 
                      key={chat.id} 
                      onClick={() => !isMultiSelect && loadConversation(chat.id)}
                      className={`group flex items-center justify-between px-2 py-1.5 text-xs rounded-lg transition-colors cursor-pointer ${
                          currentConversationId === chat.id 
                              ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/30'
                              : 'text-[var(--text-secondary)] hover:bg-gray-500/5 hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {isMultiSelect && (
                          <button onClick={(e) => toggleSelection(chat.id, e)} className="pr-1 flex-shrink-0 text-[var(--text-secondary)]">
                              {selectedChats.has(chat.id) ? <CheckSquare size={12} className="text-blue-500" /> : <div className="w-3 h-3 border border-[var(--text-secondary)] rounded-sm opacity-50" />}
                          </button>
                      )}
                      {editingChatId === chat.id ? (
                          <div className="flex-1 flex items-center px-1 py-0.5 gap-1 bg-[var(--bg-primary)] rounded border border-blue-500 mr-1" onClick={e => e.stopPropagation()}>
                              <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') handleRenameSubmit(chat.id); if (e.key === 'Escape') setEditingChatId(null); }} autoFocus className="flex-1 bg-transparent text-base md:text-xs text-[var(--text-primary)] outline-none min-w-0" />
                              <button onClick={(e) => handleRenameSubmit(chat.id, e)} className="p-0.5 text-blue-500 hover:bg-blue-50 rounded"><Check size={10}/></button>
                              <button onClick={(e) => { e.stopPropagation(); setEditingChatId(null); }} className="p-0.5 text-gray-500 hover:bg-gray-200 rounded"><X size={10}/></button>
                          </div>
                      ) : (
                          <span className={`flex-1 truncate ${chat.is_pinned ? 'font-medium text-blue-600 dark:text-blue-400' : ''}`}>{chat.is_pinned && '📌 '}{chat.title}</span>
                      )}
                      {!isMultiSelect && editingChatId !== chat.id && (
                          <div className={`flex-shrink-0 ml-1 flex items-center justify-center ${currentConversationId === chat.id ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'} transition-opacity`} onClick={e => e.stopPropagation()}>
                              <Menu as="div" className="relative inline-block text-left">
                                  <Menu.Button className={`p-0.5 rounded transition-colors outline-none flex items-center justify-center ${currentConversationId === chat.id ? 'text-blue-600 hover:bg-blue-600/10' : 'text-[var(--text-secondary)] hover:bg-black/10'}`}>
                                      <MoreHorizontal size={14} />
                                  </Menu.Button>
                                  <Transition enter="transition duration-100 ease-out" enterFrom="transform scale-95 opacity-0" enterTo="transform scale-100 opacity-100" leave="transition duration-75 ease-out" leaveFrom="transform scale-100 opacity-100" leaveTo="transform scale-95 opacity-0">
                                      <Menu.Items className="absolute right-0 top-full mt-1 w-48 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] shadow-2xl z-[150] p-1 focus:outline-none">
                                          <Menu.Item>{({active}) => <button onClick={(e) => { e.stopPropagation(); handleUpdateConversation(chat.id, { is_pinned: !chat.is_pinned }); }} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-primary)] flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs transition-colors`}><span>{chat.is_pinned ? 'Unpin' : 'Pin'}</span><span className="text-[9px] text-[var(--text-secondary)]">P</span></button>}</Menu.Item>
                                          <Menu.Item>{({active}) => <button onClick={(e) => { e.stopPropagation(); setEditingChatId(chat.id); setEditTitle(chat.title); }} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-primary)] flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs transition-colors`}><span>Rename</span><span className="text-[9px] text-[var(--text-secondary)]">R</span></button>}</Menu.Item>
                                          
                                          <Menu as="div" className="relative w-full">
                                            <Menu.Button className="w-full text-left">
                                                {({active}) => <button className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-primary)] flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs transition-colors`}><span>Change project</span><ChevronRight size={10} className="text-[var(--text-secondary)]"/></button>}
                                            </Menu.Button>
                                            <Menu.Items className="absolute right-full top-0 mr-1 w-40 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] shadow-2xl z-[200] p-1">
                                                {projects.filter(p => p.id !== activeProjectId).map(p => (
                                                    <Menu.Item key={p.id}>{({active}) => <button onClick={(e) => { e.stopPropagation(); handleUpdateConversation(chat.id, { project_id: p.id }); }} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-primary)] flex w-full items-center rounded-md px-2 py-1.5 text-xs truncate transition-colors`}>{p.name}</button>}</Menu.Item>
                                                ))}
                                            </Menu.Items>
                                          </Menu>
                                          
                                          <Menu.Item>{({active}) => <button onClick={(e) => { e.stopPropagation(); handleUpdateConversation(chat.id, { remove_project: true }); }} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-primary)] flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs transition-colors`}><span>Remove from project</span></button>}</Menu.Item>
                                          <div className="border-t border-[var(--border-color)] my-1"></div>
                                          <Menu.Item>{({active}) => <button onClick={(e) => handleDeleteChat(chat.id, e)} className={`${active ? 'bg-red-50 dark:bg-red-900/10' : ''} text-red-500 flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs transition-colors`}><span>Delete</span><span className="text-[9px] text-red-400">D</span></button>}</Menu.Item>
                                      </Menu.Items>
                                  </Transition>
                              </Menu>
                          </div>
                      )}
                    </li>
                ))
            )}
          </ul>
        </div>

        <div className="p-2 border-t border-[var(--border-color)] w-[260px] flex items-center justify-between gap-1">
          <Menu as="div" className="relative flex-1">
            <Menu.Button className="w-full flex items-center gap-2 px-2 py-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-gray-500/10 rounded-md transition-colors text-[10px] outline-none">
              <div className="w-5 h-5 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-600 dark:text-blue-400 font-bold text-xs relative overflow-hidden">
                {currentUser?.profile_photo_url ? (
                   <img src={`${baseURL}${currentUser.profile_photo_url}`} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                   userDisplayName.charAt(0).toUpperCase()
                )}
              </div>
              <span className="flex-1 text-left truncate">{userDisplayName} • {isProUser ? 'Pro' : 'Free'}</span>
            </Menu.Button>
            <Transition enter="transition duration-100 ease-out" enterFrom="transform scale-95 opacity-0" enterTo="transform scale-100 opacity-100" leave="transition duration-75 ease-out" leaveFrom="transform scale-100 opacity-100" leaveTo="transform scale-95 opacity-0">
              <Menu.Items className="absolute bottom-full left-0 mb-2 w-56 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] shadow-2xl overflow-visible focus:outline-none z-50">
                <div className="px-3 py-2 border-b border-[var(--border-color)]">
                  <p className="text-[10px] text-[var(--text-primary)] font-medium truncate">{userEmail || 'Loading account…'}</p>
                </div>
                <div className="p-1">
                  <Menu.Item>{({ active }) => (<button onClick={() => setIsSettingsOpen(true)} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-secondary)] group flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-[10px] transition-colors`}><Settings size={12} /> Settings</button>)}</Menu.Item>
                  
                  {/* GET HELP - DIRECT BUTTON TO WIDGET */}
                  <Menu.Item>{({ active }) => (
                    <button onClick={() => setIsHelpOpen(true)} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-secondary)] group flex w-full items-center justify-between rounded-md px-2 py-1.5 text-[10px] transition-colors`}>
                      <div className="flex items-center gap-2"><CircleHelp size={12} /> Get help</div>
                    </button>
                  )}</Menu.Item>

                  {/* LEARN MORE SUBMENU */}
                  <div className="relative group/learn">
                    <div className="w-full flex items-center justify-between rounded-md px-2 py-1.5 text-[10px] transition-colors text-[var(--text-secondary)] hover:bg-gray-500/5 hover:text-[var(--text-primary)] cursor-pointer">
                      <div className="flex items-center gap-2"><Library size={12} /> Learn more</div> <ChevronRight size={12} />
                    </div>
                    <div className="absolute left-[98%] bottom-0 w-48 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] shadow-2xl overflow-hidden z-[100] p-1 opacity-0 invisible group-hover/learn:opacity-100 group-hover/learn:visible transition-all duration-200">
                      <Menu.Item>{({ active }) => (<button onClick={() => navigate('/learn-more#about')} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-secondary)] group flex w-full items-center justify-between rounded-md px-2 py-1.5 text-[10px] transition-colors`}><span>About Delofy</span><ArrowUpRight size={12}/></button>)}</Menu.Item>
                      <Menu.Item>{({ active }) => (<button onClick={() => navigate('/learn-more#usage')} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-secondary)] group flex w-full items-center justify-between rounded-md px-2 py-1.5 text-[10px] transition-colors`}><span>Usage policy</span><ArrowUpRight size={12}/></button>)}</Menu.Item>
                      <Menu.Item>{({ active }) => (<button onClick={() => navigate('/learn-more#privacy')} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-secondary)] group flex w-full items-center justify-between rounded-md px-2 py-1.5 text-[10px] transition-colors`}><span>Privacy policy</span><ArrowUpRight size={12}/></button>)}</Menu.Item>
                      <Menu.Item>{({ active }) => (<button onClick={() => navigate('/learn-more#terms')} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-secondary)] group flex w-full items-center justify-between rounded-md px-2 py-1.5 text-[10px] transition-colors`}><span>Terms of service</span><ArrowUpRight size={12}/></button>)}</Menu.Item>
                    </div>
                  </div>

                </div>
                <div className="p-1 border-t border-[var(--border-color)]">
                  <Menu.Item>{({ active }) => (<button onClick={() => setIsUpgradeModalOpen(true)} className={`${active ? 'bg-gray-500/5' : ''} text-blue-600 group flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-[10px] transition-colors font-medium`}><ArrowUpRight size={12} /> Upgrade to Pro</button>)}</Menu.Item>
                  <Menu.Item>{({ active }) => (<button onClick={handleLogout} className={`${active ? 'bg-gray-500/5' : ''} text-red-500 group flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-[10px] transition-colors`}><LogOut size={12} /> Log out</button>)}</Menu.Item>
                </div>
              </Menu.Items>
            </Transition>
          </Menu>
          <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-gray-500/10 rounded-md transition-colors" title="Toggle theme">
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>
        </div>
      </div>

      {/* MAIN DUAL-PANE CONTAINER */}
      <div className="flex-1 flex min-w-0 min-h-0 overflow-hidden relative">
        <div className="flex-1 min-w-0 min-h-0 flex flex-col relative bg-[var(--bg-primary)] z-10 transition-all duration-300">
        
        {/* UNIVERSAL MOBILE HEADER */}
        <header className="md:hidden h-12 flex items-center justify-between px-4 z-20 border-b border-[var(--border-color)] bg-[var(--bg-primary)] flex-shrink-0">
          <div className="flex items-center gap-3">
              <button onClick={toggleSidebar} className="p-1.5 -ml-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-gray-500/10 rounded transition-colors">
                <MenuIcon size={20} />
              </button>
          </div>
          {activeView === 'chat' && (
              <div className="flex items-center gap-2">
                  <button onClick={() => setIsTempChat(!isTempChat)} className={`p-1.5 rounded-md transition-colors ${isTempChat ? 'bg-gray-800 text-white dark:bg-gray-200 dark:text-gray-900' : 'text-[var(--text-secondary)] hover:bg-gray-500/10'}`} title="Toggle Temporary Chat">
                    <Eraser size={14} />
                  </button>
                  {currentConversationId && (
                    <button onClick={() => handleRunPreview()} disabled={isPreviewing} className="flex items-center gap-1 px-2.5 py-1 bg-black hover:bg-gray-800 text-white rounded text-[9px] font-semibold uppercase tracking-wider transition-colors disabled:opacity-50">
                        {isPreviewing ? <Loader2 size={10} className="animate-spin" /> : <Monitor size={10} />} Run
                    </button>
                  )}
              </div>
          )}
        </header>

        {/* CONDITIONAL RENDER: CHAT UI */}
        {activeView === 'chat' && (
          <div className="flex-1 min-w-0 min-h-0 flex flex-col relative bg-[var(--bg-primary)] z-10 transition-all duration-300">
            
            <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
              <div className="absolute -top-[10%] -left-[10%] w-[50%] h-[50%] rounded-full bg-blue-500/10 dark:bg-blue-600/10 blur-[100px] mix-blend-multiply dark:mix-blend-screen animate-[pulse_8s_ease-in-out_infinite]"></div>
              <div className="absolute top-[20%] -right-[10%] w-[40%] h-[60%] rounded-full bg-purple-500/10 dark:bg-purple-600/10 blur-[100px] mix-blend-multiply dark:mix-blend-screen animate-[pulse_10s_ease-in-out_infinite_2s]"></div>
            </div>

            {/* DESKTOP HEADER (Hidden on mobile) */}
            <header className="hidden md:flex h-12 items-center justify-between px-3 z-10 relative border-b border-[var(--border-color)] bg-[var(--bg-primary)]">
              <div className="flex items-center gap-3">
                  <button onClick={toggleSidebar} className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-gray-500/10 rounded transition-colors">
                    <MenuIcon size={16} />
                  </button>
                  {activeProjectId && (
                     <div className="flex items-center text-sm">
                         <span className="text-[var(--text-secondary)] font-medium">Delofy</span>
                         <span className="mx-2 text-[var(--text-secondary)]">/</span>
                         <Menu as="div" className="relative">
                            <Menu.Button className="flex items-center gap-1 text-[var(--text-primary)] font-semibold hover:bg-gray-500/10 px-2 py-1 rounded-md transition-colors outline-none">
                                {projects.find(p => p.id === activeProjectId)?.name || 'Project'} <ChevronDown size={14} className="text-[var(--text-secondary)]" />
                            </Menu.Button>
                            <Transition enter="transition duration-100 ease-out" enterFrom="transform scale-95 opacity-0" enterTo="transform scale-100 opacity-100" leave="transition duration-75 ease-out" leaveFrom="transform scale-100 opacity-100" leaveTo="transform scale-95 opacity-0">
                                <Menu.Items className="absolute left-0 top-full mt-1 w-48 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] shadow-2xl z-[100] p-1 focus:outline-none">
                                    <Menu.Item>{({active}) => <button onClick={() => { setActiveProjectId(null); setActiveView('projects'); }} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-primary)] flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs transition-colors`}><FolderKanban size={14}/> View all projects</button>}</Menu.Item>
                                </Menu.Items>
                            </Transition>
                         </Menu>
                     </div>
                  )}
              </div>
              
              <div className="flex items-center gap-2">
                  <button onClick={() => setIsTempChat(!isTempChat)} className={`p-1.5 rounded-md transition-colors ${isTempChat ? 'bg-gray-800 text-white dark:bg-gray-200 dark:text-gray-900' : 'text-[var(--text-secondary)] hover:bg-gray-500/10'}`} title="Toggle Temporary Chat">
                    <Eraser size={14} />
                  </button>
                  {currentConversationId && (
                    <button onClick={() => handleRunPreview()} disabled={isPreviewing} className="flex items-center gap-1 px-2.5 py-1 bg-black hover:bg-gray-800 text-white rounded text-[9px] font-semibold uppercase tracking-wider transition-colors disabled:opacity-50">
                        {isPreviewing ? <Loader2 size={10} className="animate-spin" /> : <Monitor size={10} />} Run
                    </button>
                  )}
              </div>
            </header>

            <main ref={chatScrollRef} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-8 flex flex-col z-10 relative scroll-smooth custom-scrollbar">
              {messages.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center fade-in">
                  <div className="text-center space-y-2">
                      <h1 className="text-2xl font-serif text-[var(--text-primary)] tracking-tight">{isTempChat ? "Just stopping by?" : greeting}</h1>
                      {isTempChat && <p className="text-xs text-[var(--text-secondary)]">Temporary chats don't appear in history.</p>}
                  </div>
                </div>
              ) : (
                <div className="w-full max-w-[95%] sm:max-w-[85%] mx-auto flex flex-col gap-5 pb-4 fade-in">
                  {messages.map((msg, index) => (
                    <div key={index} className={`group flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                      
                      <div className={`flex w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                          {msg.role === 'ai' && (
                          <div className="w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0 mr-3 mt-1">
                              <img src={theme === 'dark' ? '/logo darkmode.png' : '/logo whitemode.png'} alt="AI" className="w-4 h-4 object-contain" onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.parentElement!.innerHTML = '<span class="text-[10px] font-serif font-bold">D</span>'; }} />
                          </div>
                          )}
                          
                          <div className={`max-w-[95%] sm:max-w-[85%] min-w-0 overflow-hidden ${msg.role === 'user' ? 'bg-black/5 dark:bg-white/10 text-[var(--text-primary)] rounded-2xl rounded-tr-sm backdrop-blur-sm' : 'bg-transparent border border-[var(--border-color)] text-[var(--text-primary)] rounded-2xl rounded-tl-sm'}`}>
                            
                            {msg.attachment && (
                              <div className="flex items-center gap-2 p-1.5 bg-blue-500/10 border border-blue-500/20 rounded mb-2">
                                <PaperclipIcon size={12} className="text-blue-500" />
                                <span className="text-[10px] font-medium text-blue-600 dark:text-blue-400">{msg.attachment}</span>
                              </div>
                            )}

                            {msg.role === 'user' ? (
                                editingMessageIndex === index ? (
                                    <div className="flex flex-col gap-2 w-full min-w-[250px]">
                                        <textarea value={editMessageContent} onChange={e => setEditMessageContent(e.target.value)} className="w-full bg-[var(--bg-primary)] border border-blue-500 rounded-lg p-2 text-base md:text-xs text-[var(--text-primary)] outline-none resize-none min-h-[80px]" />
                                        <div className="flex justify-end gap-2">
                                            <button onClick={() => setEditingMessageIndex(null)} className="px-3 py-1 bg-[var(--bg-secondary)] hover:bg-gray-200 dark:hover:bg-gray-700 text-[var(--text-primary)] text-xs rounded transition-colors">Cancel</button>
                                            <button onClick={() => { setMessages(prev => prev.slice(0, index)); handleSend(editMessageContent); setEditingMessageIndex(null); }} className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded transition-colors">Send</button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="text-sm leading-relaxed whitespace-pre-wrap px-4 py-2.5">{msg.content}</div>
                                )
                            ) : (
                                <div className="flex flex-col gap-2 markdown-body text-sm py-2.5 px-4">
                                    {parseMessageContent(msg.content).map((block: any, bi: number) => {
                                        if (block.type === 'text') {
                                            return (
                                                <ReactMarkdown
                                                    key={bi}
                                                    remarkPlugins={[remarkGfm]}
                                                    components={{
                                                        table: ({node, ...props}) => (
                                                            <div className="overflow-x-auto w-full my-4 rounded-xl border border-[var(--border-color)] shadow-sm">
                                                                <table className="w-full text-left border-collapse text-xs md:text-sm" {...props} />
                                                            </div>
                                                        ),
                                                        thead: ({node, ...props}) => <thead className="bg-gray-50/50 dark:bg-gray-800/50 border-b border-[var(--border-color)]" {...props} />,
                                                        th: ({node, ...props}) => <th className="px-4 py-3 font-semibold text-[var(--text-primary)]" {...props} />,
                                                        td: ({node, ...props}) => <td className="px-4 py-3 border-b border-[var(--border-color)] last:border-0 text-[var(--text-secondary)]" {...props} />,
                                                        tr: ({node, ...props}) => <tr className="hover:bg-gray-50/30 dark:hover:bg-gray-800/30 transition-colors" {...props} />,
                                                        p: ({node, ...props}) => <p className="mb-2 last:mb-0 leading-relaxed" {...props} />,
                                                        ul: ({node, ...props}) => <ul className="list-disc pl-4 mb-2 space-y-1" {...props} />,
                                                        ol: ({node, ...props}) => <ol className="list-decimal pl-4 mb-2 space-y-1" {...props} />,
                                                        li: ({node, ...props}) => <li className="pl-1" {...props} />
                                                    }}
                                                >
                                                    {block.content}
                                                </ReactMarkdown>
                                            );
                                        }
                                        if (block.type === 'code') {
                                            const ext = (block.filename.split('.').pop() || 'txt').toLowerCase();
                                            const runnable = ['py','js','ts','jsx','tsx','html','sh','bash','rb','go','java','c','cpp','rs','php','lua','kt','swift'].includes(ext);
                                            return (
                                                <div key={bi} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 p-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl shadow-sm my-2 not-prose">
                                                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                                        <div className="w-9 h-9 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-500 flex-shrink-0">
                                                            <FileCode2 size={16} />
                                                        </div>
                                                        <div className="flex flex-col min-w-0">
                                                            <span className="font-semibold text-[var(--text-primary)] text-xs truncate">{block.filename}</span>
                                                            <span className="text-[9px] text-[var(--text-secondary)] uppercase tracking-wider font-bold">{ext}</span>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-1 flex-shrink-0 w-full sm:w-auto">
                                                        <button
                                                            onClick={() => setActiveCodePane(block)}
                                                            className="flex-1 sm:flex-none px-3 py-1.5 bg-gray-500/10 hover:bg-gray-500/20 text-[var(--text-primary)] rounded-full text-[10px] font-semibold transition-colors flex items-center justify-center gap-1"
                                                        >
                                                            <Maximize2 size={10} /> Open
                                                        </button>
                                                        <button
                                                            onClick={(e) => handleDownloadArtifact(block.filename, block.code, e)}
                                                            className="p-1.5 text-[var(--text-secondary)] hover:text-blue-500 hover:bg-blue-500/10 rounded-full transition-colors"
                                                            title="Download file"
                                                        >
                                                            <Download size={14} />
                                                        </button>
                                                        {runnable && (currentConversationId || ['html', 'jsx', 'tsx'].includes(ext)) && (
                                                            <button
                                                                onClick={(e) => { e.stopPropagation(); handleRunPreview(block); }}
                                                                disabled={isPreviewing}
                                                                className="p-1.5 text-[var(--text-secondary)] hover:text-green-500 hover:bg-green-500/10 rounded-full transition-colors disabled:opacity-40"
                                                                title="Run code"
                                                            >
                                                                {isPreviewing ? <Loader2 size={14} className="animate-spin" /> : <Monitor size={14} />}
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        }
                                        return null;
                                    })}

                                    {msg.system_action === 'soft_pause' && (
                                        <button onClick={handleUnlockSoftPause} className="mt-3 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-xs font-semibold shadow-sm transition-colors w-fit">
                                            Unlock Next 25 Requests
                                        </button>
                                    )}
                                </div>
                            )}
                          </div>
                      </div>
                      
                      {/* USER ACTION BUTTONS */}
                      {msg.role === 'user' && editingMessageIndex !== index && (
                          <div className="opacity-100 lg:opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-end gap-1 mt-2 mr-1 text-[var(--text-secondary)]">
                              <button onClick={() => { setEditingMessageIndex(index); setEditMessageContent(msg.content); }} className="p-1.5 hover:bg-black/5 dark:hover:bg-white/10 hover:text-[var(--text-primary)] rounded-full transition-colors" title="Edit">
                                  <Edit3 size={14} strokeWidth={1.5} />
                              </button>
                              <button onClick={() => handleCopyMessage(msg.content, index)} className="p-1.5 hover:bg-black/5 dark:hover:bg-white/10 hover:text-[var(--text-primary)] rounded-full transition-colors" title="Copy">
                                  {copiedMessageId === index ? <Check size={14} className="text-green-500" /> : <Copy size={14} strokeWidth={1.5} />}
                              </button>
                          </div>
                      )}
                      
                      {/* ACTION BUTTONS */}
                      {msg.role === 'ai' && (
                          <div className="opacity-100 lg:opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 mt-2 ml-9 text-[var(--text-secondary)]">
                              <button onClick={() => handleCopyMessage(msg.content, index)} className="p-1.5 hover:bg-black/5 dark:hover:bg-white/10 hover:text-[var(--text-primary)] rounded-full transition-colors" title="Copy">
                                  {copiedMessageId === index ? <Check size={14} className="text-green-500" /> : <Copy size={14} strokeWidth={1.5} />}
                              </button>
                              <button onClick={() => handleRegenerate(index)} disabled={isGenerating} className="p-1.5 hover:bg-black/5 dark:hover:bg-white/10 hover:text-[var(--text-primary)] rounded-full transition-colors disabled:opacity-30" title="Regenerate">
                                  <RotateCcw size={14} strokeWidth={1.5} />
                              </button>
                          </div>
                      )}
                    </div>
                  ))}
                  
                  {/* 2. THE NEW SMART SPINNER */}
                  {isGenerating && (
                    <div className="flex justify-start fade-in">
                      <div className="w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0 mr-3 mt-1 overflow-hidden">
                         <div className="w-3 h-3 border-2 border-[var(--text-secondary)] border-t-[var(--text-primary)] rounded-full animate-spin"></div>
                      </div>
                      <div className="flex items-center text-[var(--text-secondary)] text-sm mt-1.5">
                         {AI_THOUGHT_PROCESS[thoughtIndex]}
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} className="h-2" />
                </div>
              )}
            </main>

            <div className="p-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] max-w-3xl w-full mx-auto z-10 relative flex flex-col gap-2 flex-shrink-0">
              <div className="relative bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl shadow-sm focus-within:border-gray-400 dark:focus-within:border-gray-600 transition-colors">
                
                <div className="absolute -top-10 left-2 flex items-center gap-1.5">
                    {uploadedFile && (
                      <div className="flex items-center gap-1.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 px-2 py-1 rounded text-[10px] font-medium">
                        <Paperclip size={10} />
                        {uploadedFile.filename}
                        <button onClick={() => setUploadedFile(null)} className="ml-1 hover:text-red-500"><X size={10} /></button>
                      </div>
                    )}
                    {selectedSkill && (
                      <div className="flex items-center gap-1.5 bg-purple-500/10 text-purple-600 dark:text-purple-400 px-2 py-1 rounded text-[10px] font-medium">
                        <BrainCircuit size={10} />
                        {selectedSkill}
                        <button onClick={() => setSelectedSkill(null)} className="ml-1 hover:text-red-500"><X size={10} /></button>
                      </div>
                    )}
                </div>

                {/* HIDDEN FILE INPUT */}
                <input type="file" id="file-upload" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept=".pdf,.docx,.csv,.txt,.py,.js,.ts,.json,.md,.png,.jpg,.jpeg,.webp,.gif,.mp4,.mov" />

                {/* PLUS & SKILLS MENU */}
                <div className="absolute left-2 bottom-2 z-20">
                  <Menu as="div" className="relative">
                    <Menu.Button className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-gray-500/10 rounded transition-colors outline-none"><Plus size={18} /></Menu.Button>
                    <Transition enter="transition duration-100 ease-out" enterFrom="transform scale-95 opacity-0 translate-y-2" enterTo="transform scale-100 opacity-100 translate-y-0" leave="transition duration-75 ease-out" leaveFrom="transform scale-100 opacity-100 translate-y-0" leaveTo="transform scale-95 opacity-0 translate-y-2">
                      
                      <Menu.Items className="absolute bottom-full left-0 mb-2 w-52 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] shadow-2xl overflow-visible focus:outline-none z-[150] p-1">
                        
                        <Menu.Item>{({ active, close }) => (
                          <button onClick={(e) => { 
                              e.preventDefault(); 
                              close();
                              setTimeout(() => document.getElementById('file-upload')?.click(), 100);
                          }} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-secondary)] group flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs transition-colors`}>
                            <div className="flex items-center gap-2"><Paperclip size={12} /> Upload File</div>
                          </button>
                        )}</Menu.Item>

                        <div className="border-t border-[var(--border-color)] my-1"></div>
                        
                        <div className="relative group/skill">
                          <div className="w-full flex items-center justify-between rounded-md px-2 py-1.5 text-xs transition-colors text-[var(--text-secondary)] hover:bg-gray-500/5 hover:text-[var(--text-primary)] cursor-pointer">
                            <div className="flex items-center gap-2"><BrainCircuit size={12} /> Agent Skills</div> <ChevronRight size={12} />
                          </div>
                          <div className="absolute left-0 sm:left-[95%] bottom-full sm:bottom-auto sm:top-0 mb-2 sm:mb-0 w-48 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] shadow-2xl overflow-hidden z-[100] p-1 opacity-0 invisible group-hover/skill:opacity-100 group-hover/skill:visible transition-all duration-200">
                            <Menu.Item>{({ active }) => (<button onClick={() => setSelectedSkill('Full Stack Architect')} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-secondary)] group flex w-full items-center justify-between rounded-md px-2 py-1.5 text-[10px] transition-colors`}><div className="flex items-center gap-2"><Code2 size={12} /> Full Stack</div>{selectedSkill === 'Full Stack Architect' && <Check size={12} className="text-purple-500" />}</button>)}</Menu.Item>
                            <Menu.Item>{({ active }) => (<button onClick={() => setSelectedSkill('Database Architect')} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-secondary)] group flex w-full items-center justify-between rounded-md px-2 py-1.5 text-[10px] transition-colors`}><div className="flex items-center gap-2"><Library size={12} /> Database</div>{selectedSkill === 'Database Architect' && <Check size={12} className="text-purple-500" />}</button>)}</Menu.Item>
                            <Menu.Item>{({ active }) => (<button onClick={() => setSelectedSkill('Code Debugger')} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-secondary)] group flex w-full items-center justify-between rounded-md px-2 py-1.5 text-[10px] transition-colors`}><div className="flex items-center gap-2"><Settings size={12} /> Debugger</div>{selectedSkill === 'Code Debugger' && <Check size={12} className="text-purple-500" />}</button>)}</Menu.Item>
                            <Menu.Item>{({ active }) => (<button onClick={() => setSelectedSkill('Ghostwriter (Human English)')} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-secondary)] group flex w-full items-center justify-between rounded-md px-2 py-1.5 text-[10px] transition-colors`}><div className="flex items-center gap-2"><Sparkles size={12} /> Ghostwriter</div>{selectedSkill === 'Ghostwriter (Human English)' && <Check size={12} className="text-purple-500" />}</button>)}</Menu.Item>
                            <Menu.Item>{({ active }) => (<button onClick={() => setSelectedSkill('Insights Analyst')} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-secondary)] group flex w-full items-center justify-between rounded-md px-2 py-1.5 text-[10px] transition-colors`}><div className="flex items-center gap-2"><FileCode2 size={12} /> Insights</div>{selectedSkill === 'Insights Analyst' && <Check size={12} className="text-purple-500" />}</button>)}</Menu.Item>
                            <Menu.Item>{({ active }) => (<button onClick={() => setSelectedSkill('God Mode')} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-secondary)] group flex w-full items-center justify-between rounded-md px-2 py-1.5 text-[10px] transition-colors`}><div className="flex items-center gap-2"><Zap size={12} /> God Mode</div>{selectedSkill === 'God Mode' && <Check size={12} className="text-purple-500" />}</button>)}</Menu.Item>
                            <div className="border-t border-[var(--border-color)] my-1"></div>
                            <Menu.Item>{({ active }) => (<button onClick={() => setSelectedSkill(null)} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-secondary)] group flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-[10px] transition-colors`}><Settings size={12} /> Clear Skill</button>)}</Menu.Item>
                          </div>
                        </div>

                        <div className="border-t border-[var(--border-color)] my-1"></div>
                        
                        {/* DESIGN SYSTEM BUTTON */}
                        <Menu.Item>{({ active, close }) => (
                          <button onClick={(e) => { e.preventDefault(); close(); setIsDesignSystemOpen(true); }} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-secondary)] group flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs transition-colors`}>
                            <div className="flex items-center gap-2"><Palette size={12} /> Design System</div> <ChevronRight size={12} />
                          </button>
                        )}</Menu.Item>
                        
                        {/* MEMORY TOGGLE BUTTON */}
                        <Menu.Item>{({ active }) => (
                          <button onClick={(e) => { e.preventDefault(); setIsMemoryEnabled(!isMemoryEnabled); }} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-secondary)] group flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs transition-colors`}>
                            <div className="flex items-center gap-2"><Library size={12} /> Memory</div> 
                            <div className={`w-6 h-3.5 rounded-full flex items-center px-0.5 transition-colors ${isMemoryEnabled ? 'bg-blue-500' : 'bg-gray-300 dark:bg-gray-700'}`}>
                              <div className={`w-2.5 h-2.5 bg-white rounded-full transition-transform ${isMemoryEnabled ? 'translate-x-2.5' : 'translate-x-0'}`}></div>
                            </div>
                          </button>
                        )}</Menu.Item>

                      </Menu.Items>
                    </Transition>
                  </Menu>
                </div>

                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={selectedSkill ? `${selectedSkill} mode active...` : "Ask a question..."}
                  className="w-full bg-transparent text-[var(--text-primary)] text-base md:text-sm pl-10 pr-20 pt-4 pb-12 focus:outline-none resize-none min-h-[56px] max-h-[150px] overflow-y-auto rounded-2xl"
                  rows={1}
                  style={{ height: 'auto' }}
                  onInput={(e) => {
                      const target = e.target as HTMLTextAreaElement;
                      target.style.height = 'auto';
                      target.style.height = `${target.scrollHeight}px`;
                  }}
                />

                <div className="absolute bottom-2 left-10 right-2 flex items-center justify-between">
                  <Menu as="div" className="relative z-20">
                    <Menu.Button className="flex items-center gap-1 text-[10px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-gray-500/5 rounded px-2 py-1 transition-colors outline-none font-medium">
                      <span className="text-[var(--text-primary)]">{selectedModel}</span> 
                      <ChevronDown size={10} className="ml-0.5" />
                    </Menu.Button>
                    <Transition enter="transition duration-100 ease-out" enterFrom="transform scale-95 opacity-0 translate-y-2" enterTo="transform scale-100 opacity-100 translate-y-0" leave="transition duration-75 ease-out" leaveFrom="transform scale-100 opacity-100 translate-y-0" leaveTo="transform scale-95 opacity-0 translate-y-2">
                      <Menu.Items className="absolute bottom-full left-0 mb-2 w-64 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-2xl ring-1 ring-black/5 overflow-hidden focus:outline-none z-50 p-1">
                        <Menu.Item>{({ active }) => (<button onClick={() => setSelectedModel('Delofy Plus 4.0')} className={`${active ? 'bg-gray-500/5' : ''} group flex flex-col w-full rounded-md px-2 py-1.5 text-left transition-colors`}><div className="flex items-center justify-between w-full"><span className="text-xs font-medium text-[var(--text-primary)]">Delofy Plus 4.0</span>{selectedModel === 'Delofy Plus 4.0' && <Sparkles size={12} className="text-blue-500" />}</div></button>)}</Menu.Item>
                        
                        {/* FIRST FIX IS RIGHT HERE */}
                        <Menu.Item>{({ active }) => (
                          <button 
                            onClick={() => {
                              if (!isProUser) {
                                setIsUpgradeModalOpen(true);
                              } else {
                                setSelectedModel('Delofy Pro 6.0');
                              }
                            }} 
                            className={`${active ? 'bg-gray-500/5' : ''} group flex flex-col w-full rounded-md px-2 py-1.5 text-left transition-colors`}
                          >
                            <div className="flex items-center justify-between w-full">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-medium text-[var(--text-primary)]">Delofy Pro 6.0</span>
                                <span className="px-1 py-0.5 rounded text-[8px] font-bold bg-blue-500/10 text-blue-600 border border-blue-500/20">PRO</span>
                              </div>
                              {selectedModel === 'Delofy Pro 6.0' && <Sparkles size={12} className="text-blue-500" />}
                            </div>
                          </button>
                        )}</Menu.Item>

                      </Menu.Items>
                    </Transition>
                  </Menu>

                  <div className="flex items-center gap-1">
                      <button onClick={handleVoiceTyping} className={`p-1.5 rounded transition-colors ${isListening ? 'text-red-500 bg-red-500/10' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-gray-500/10'}`}><Mic size={14} /></button>
                      <button onClick={() => handleSend()} disabled={(!prompt.trim() && !uploadedFile) || isGenerating} className="p-1.5 bg-[var(--text-primary)] text-[var(--bg-secondary)] rounded hover:opacity-90 transition-opacity disabled:opacity-20 flex items-center justify-center">
                        {isGenerating ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                      </button>
                  </div>
                </div>
              </div>
              <div className="text-center text-[9px] text-[var(--text-secondary)] tracking-wide mt-1">Delofy AI utilizes a proprietary gateway. Always verify critical code.</div>
            </div>
          </div>
        )}

        {/* CONDITIONAL RENDER: PROJECTS DASHBOARD */}
        {activeView === 'projects' && (
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-8 fade-in bg-[var(--bg-primary)] custom-scrollbar">
            <div className="max-w-5xl mx-auto mt-2 sm:mt-4">
              
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                  <h1 className="text-2xl font-serif text-[var(--text-primary)] tracking-tight">Projects</h1>
                </div>
                <div className="flex items-center gap-3">
                  
                  {isProjectSearchActive ? (
                      <div className="flex items-center gap-2 px-3 py-1 bg-[var(--bg-secondary)] border border-blue-500 rounded-lg fade-in">
                          <Search size={14} className="text-blue-500" />
                          <input 
                              type="text" 
                              autoFocus
                              value={projectSearchQuery}
                              onChange={e => setProjectSearchQuery(e.target.value)}
                              placeholder="Search..." 
                              className="bg-transparent border-none text-base md:text-xs text-[var(--text-primary)] outline-none w-20 sm:w-32"
                          />
                          <button onClick={() => { setIsProjectSearchActive(false); setProjectSearchQuery(''); }} className="text-gray-400 hover:text-[var(--text-primary)]"><X size={12}/></button>
                      </div>
                  ) : (
                      <button onClick={() => setIsProjectSearchActive(true)} className="flex items-center gap-2 px-3 py-1.5 bg-[var(--bg-secondary)] border border-[var(--border-color)] hover:border-gray-400 transition-colors rounded-lg">
                          <Search size={14} className="text-[var(--text-secondary)]" />
                      </button>
                  )}

                  <button onClick={() => setProjectFilterStatus(projectFilterStatus === 'active' ? 'archived' : 'active')} className={`p-1.5 rounded-lg transition-colors border ${projectFilterStatus === 'archived' ? 'bg-blue-500/10 text-blue-500 border-blue-500/30' : 'text-[var(--text-secondary)] bg-[var(--bg-secondary)] border-transparent hover:border-[var(--border-color)]'}`} title={`Toggle filter (Currently viewing ${projectFilterStatus} projects)`}>
                    <SlidersHorizontal size={14} />
                  </button>
                  <button onClick={() => setIsCreateProjectOpen(true)} className="px-4 py-2 bg-[var(--text-primary)] text-[var(--bg-primary)] rounded-full text-xs font-semibold hover:opacity-90 transition-opacity shadow-sm hover:-translate-y-0.5 duration-200">
                    New project
                  </button>
                </div>
              </div>

              {/* DYNAMIC PROJECT GRID */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {projects.filter(p => {
                    if (projectFilterStatus === 'active' && p.is_archived) return false;
                    if (projectFilterStatus === 'archived' && !p.is_archived) return false;
                    if (projectSearchQuery && !p.name.toLowerCase().includes(projectSearchQuery.toLowerCase())) return false;
                    return true;
                }).length === 0 ? (
                    <div className="col-span-full py-10 text-center text-xs text-[var(--text-secondary)]">No projects match your current filters.</div>
                ) : (
                  projects.filter(p => {
                    if (projectFilterStatus === 'active' && p.is_archived) return false;
                    if (projectFilterStatus === 'archived' && !p.is_archived) return false;
                    if (projectSearchQuery && !p.name.toLowerCase().includes(projectSearchQuery.toLowerCase())) return false;
                    return true;
                  }).map((project) => (
                    <div 
                        key={project.id}
                        onClick={() => { setActiveProjectId(project.id); setActiveView('project_detail'); setCurrentConversationId(null); if (window.innerWidth < 768) setIsSidebarOpen(false); }}
                        className="bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl p-5 hover:border-gray-400 dark:hover:border-gray-600 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md cursor-pointer group flex flex-col h-40 relative"
                    >
                        <div className="flex items-start gap-3">
                            <div className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-[var(--text-secondary)] flex-shrink-0">
                                <FolderKanban size={16} />
                            </div>
                            <div className="flex-1">
                                <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-0.5 truncate">{project.is_pinned && '📌 '}{project.name}</h3>
                                <p className="text-[10px] text-[var(--text-secondary)] truncate">Updated recently</p>
                            </div>
                            <div onClick={(e) => e.stopPropagation()}>
                                <Menu as="div" className="relative">
                                    <Menu.Button className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-gray-200 dark:hover:bg-gray-700 rounded-md transition-colors outline-none opacity-0 group-hover:opacity-100">
                                        <MoreHorizontal size={14} />
                                    </Menu.Button>
                                    <Transition enter="transition duration-100 ease-out" enterFrom="transform scale-95 opacity-0" enterTo="transform scale-100 opacity-100" leave="transition duration-75 ease-out" leaveFrom="transform scale-100 opacity-100" leaveTo="transform scale-95 opacity-0">
                                        <Menu.Items className="absolute right-0 top-full mt-1 w-40 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] shadow-2xl z-[150] p-1 focus:outline-none">
                                            <Menu.Item>{({ active }) => (<button onClick={(e) => { e.stopPropagation(); handleUpdateProject(project.id, { is_pinned: !project.is_pinned }); }} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-primary)] flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs transition-colors`}><span>{project.is_pinned ? 'Unpin' : 'Pin'}</span></button>)}</Menu.Item>
                                            <Menu.Item>{({ active }) => (<button onClick={(e) => { e.stopPropagation(); setProjectToEdit(project); setIsEditProjectOpen(true); }} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-primary)] flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs transition-colors`}><span>Edit details</span></button>)}</Menu.Item>
                                            <div className="border-t border-[var(--border-color)] my-1"></div>
                                            <Menu.Item>{({ active }) => (<button onClick={(e) => { e.stopPropagation(); handleUpdateProject(project.id, { is_archived: !project.is_archived }); }} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-primary)] flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs transition-colors`}><span>{project.is_archived ? 'Unarchive' : 'Archive'}</span></button>)}</Menu.Item>
                                            <Menu.Item>{({ active }) => (<button onClick={(e) => handleDeleteProject(project.id)} className={`${active ? 'bg-red-50 dark:bg-red-900/10' : ''} text-red-500 flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs transition-colors`}><span>Delete</span></button>)}</Menu.Item>
                                        </Menu.Items>
                                    </Transition>
                                </Menu>
                            </div>
                        </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
        
        {/* CONDITIONAL RENDER: PROJECT DETAIL VIEW */}
        {activeView === 'project_detail' && activeProjectId && (
          <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden bg-[var(--bg-primary)] fade-in">
             {/* Main Project Area */}
             <div className="flex-1 flex flex-col p-4 sm:p-8 overflow-y-auto custom-scrollbar">
                <div className="max-w-3xl mx-auto w-full">
                    <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)] mb-6 font-medium">
                        <button onClick={() => setActiveView('projects')} className="hover:text-[var(--text-primary)] transition-colors">Projects</button>
                        <span>/</span>
                        <span className="text-[var(--text-primary)]">{projects.find(p => p.id === activeProjectId)?.name}</span>
                        <ChevronDown size={14} />
                    </div>
                    
                    <h1 className="text-3xl font-serif text-[var(--text-primary)] mb-8 tracking-tight">{projects.find(p => p.id === activeProjectId)?.name}</h1>
                    
                    {/* INLINE CHAT INPUT */}
                    <div className="relative bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl shadow-sm focus-within:border-gray-400 dark:focus-within:border-gray-600 transition-colors mb-10">
                        
                        <div className="absolute -top-10 left-2 flex items-center gap-1.5">
                            {uploadedFile && (
                              <div className="flex items-center gap-1.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 px-2 py-1 rounded text-[10px] font-medium">
                                <Paperclip size={10} />
                                {uploadedFile.filename}
                                <button onClick={() => setUploadedFile(null)} className="ml-1 hover:text-red-500"><X size={10} /></button>
                              </div>
                            )}
                            {selectedSkill && (
                              <div className="flex items-center gap-1.5 bg-purple-500/10 text-purple-600 dark:text-purple-400 px-2 py-1 rounded text-[10px] font-medium">
                                <BrainCircuit size={10} />
                                {selectedSkill}
                                <button onClick={() => setSelectedSkill(null)} className="ml-1 hover:text-red-500"><X size={10} /></button>
                              </div>
                            )}
                        </div>

                        <div className="absolute left-2 bottom-2 z-20">
                            <Menu as="div" className="relative">
                                <Menu.Button className="p-1.5 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-colors"><Plus size={16}/></Menu.Button>
                                <Transition enter="transition duration-100 ease-out" enterFrom="transform scale-95 opacity-0 translate-y-2" enterTo="transform scale-100 opacity-100 translate-y-0" leave="transition duration-75 ease-out" leaveFrom="transform scale-100 opacity-100 translate-y-0" leaveTo="transform scale-95 opacity-0 translate-y-2">
                                    <Menu.Items className="absolute bottom-full left-0 mb-2 w-52 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] shadow-2xl overflow-visible focus:outline-none z-[150] p-1">
                                        <Menu.Item>{({ active, close }) => (<button onClick={(e) => { e.preventDefault(); close(); setTimeout(() => document.getElementById('file-upload')?.click(), 100); }} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-secondary)] group flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs transition-colors`}><div className="flex items-center gap-2"><Paperclip size={12} /> Upload File</div></button>)}</Menu.Item>
                                        <div className="border-t border-[var(--border-color)] my-1"></div>
                                        <div className="relative group/skill">
                                            <div className="w-full flex items-center justify-between rounded-md px-2 py-1.5 text-xs transition-colors text-[var(--text-secondary)] hover:bg-gray-500/5 hover:text-[var(--text-primary)] cursor-pointer">
                                                <div className="flex items-center gap-2"><BrainCircuit size={12} /> Agent Skills</div> <ChevronRight size={12} />
                                            </div>
                                            <div className="absolute left-0 sm:left-[95%] bottom-full sm:bottom-auto sm:top-0 mb-2 sm:mb-0 w-48 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] shadow-2xl overflow-hidden z-[100] p-1 opacity-0 invisible group-hover/skill:opacity-100 group-hover/skill:visible transition-all duration-200">
                                                <Menu.Item>{({ active }) => (<button onClick={() => setSelectedSkill('Full Stack Architect')} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-secondary)] group flex w-full items-center justify-between rounded-md px-2 py-1.5 text-[10px] transition-colors`}><div className="flex items-center gap-2"><Code2 size={12} /> Full Stack</div>{selectedSkill === 'Full Stack Architect' && <Check size={12} className="text-purple-500" />}</button>)}</Menu.Item>
                                                <Menu.Item>{({ active }) => (<button onClick={() => setSelectedSkill('Database Architect')} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-secondary)] group flex w-full items-center justify-between rounded-md px-2 py-1.5 text-[10px] transition-colors`}><div className="flex items-center gap-2"><Library size={12} /> Database</div>{selectedSkill === 'Database Architect' && <Check size={12} className="text-purple-500" />}</button>)}</Menu.Item>
                                                <Menu.Item>{({ active }) => (<button onClick={() => setSelectedSkill('Code Debugger')} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-secondary)] group flex w-full items-center justify-between rounded-md px-2 py-1.5 text-[10px] transition-colors`}><div className="flex items-center gap-2"><Settings size={12} /> Debugger</div>{selectedSkill === 'Code Debugger' && <Check size={12} className="text-purple-500" />}</button>)}</Menu.Item>
                                                <Menu.Item>{({ active }) => (<button onClick={() => setSelectedSkill('Ghostwriter (Human English)')} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-secondary)] group flex w-full items-center justify-between rounded-md px-2 py-1.5 text-[10px] transition-colors`}><div className="flex items-center gap-2"><Sparkles size={12} /> Ghostwriter</div>{selectedSkill === 'Ghostwriter (Human English)' && <Check size={12} className="text-purple-500" />}</button>)}</Menu.Item>
                                                <Menu.Item>{({ active }) => (<button onClick={() => setSelectedSkill('Insights Analyst')} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-secondary)] group flex w-full items-center justify-between rounded-md px-2 py-1.5 text-[10px] transition-colors`}><div className="flex items-center gap-2"><FileCode2 size={12} /> Insights</div>{selectedSkill === 'Insights Analyst' && <Check size={12} className="text-purple-500" />}</button>)}</Menu.Item>
                                                <Menu.Item>{({ active }) => (<button onClick={() => setSelectedSkill('God Mode')} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-secondary)] group flex w-full items-center justify-between rounded-md px-2 py-1.5 text-[10px] transition-colors`}><div className="flex items-center gap-2"><Zap size={12} /> God Mode</div>{selectedSkill === 'God Mode' && <Check size={12} className="text-purple-500" />}</button>)}</Menu.Item>
                                                <div className="border-t border-[var(--border-color)] my-1"></div>
                                                <Menu.Item>{({ active }) => (<button onClick={() => setSelectedSkill(null)} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-secondary)] group flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-[10px] transition-colors`}><Settings size={12} /> Clear Skill</button>)}</Menu.Item>
                                            </div>
                                        </div>
                                    </Menu.Items>
                                </Transition>
                            </Menu>
                        </div>

                        <textarea
                          value={prompt}
                          onChange={(e) => setPrompt(e.target.value)}
                          onKeyDown={(e) => {
                              if (e.key === 'Enter' && !e.shiftKey) { 
                                  e.preventDefault(); 
                                  handleSend(prompt, false, true); 
                              }
                          }}
                          placeholder={`New session in ${projects.find(p => p.id === activeProjectId)?.name}`}
                          className="w-full bg-transparent text-[var(--text-primary)] text-base md:text-sm pl-10 pr-20 pt-4 pb-12 focus:outline-none resize-none min-h-[56px] max-h-[150px] overflow-y-auto rounded-2xl"
                          rows={1}
                          style={{ height: 'auto' }}
                          onInput={(e) => {
                              const target = e.target as HTMLTextAreaElement;
                              target.style.height = 'auto';
                              target.style.height = `${target.scrollHeight}px`;
                          }}
                        />

                        <div className="absolute bottom-2 left-10 right-2 flex items-center justify-between">
                          <Menu as="div" className="relative z-20">
                            <Menu.Button className="flex items-center gap-1 text-[10px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-gray-500/5 rounded px-2 py-1 transition-colors outline-none font-medium">
                              <span className="text-[var(--text-primary)]">{selectedModel}</span> 
                              <ChevronDown size={10} className="ml-0.5" />
                            </Menu.Button>
                            <Transition enter="transition duration-100 ease-out" enterFrom="transform scale-95 opacity-0 translate-y-2" enterTo="transform scale-100 opacity-100 translate-y-0" leave="transition duration-75 ease-out" leaveFrom="transform scale-100 opacity-100 translate-y-0" leaveTo="transform scale-95 opacity-0 translate-y-2">
                              <Menu.Items className="absolute bottom-full left-0 mb-2 w-64 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-2xl ring-1 ring-black/5 overflow-hidden focus:outline-none z-50 p-1">
                                <Menu.Item>{({ active }) => (<button onClick={() => setSelectedModel('Delofy Plus 4.0')} className={`${active ? 'bg-gray-500/5' : ''} group flex flex-col w-full rounded-md px-2 py-1.5 text-left transition-colors`}><div className="flex items-center justify-between w-full"><span className="text-xs font-medium text-[var(--text-primary)]">Delofy Plus 4.0</span>{selectedModel === 'Delofy Plus 4.0' && <Sparkles size={12} className="text-blue-500" />}</div></button>)}</Menu.Item>
                                
                                {/* SECOND FIX IS RIGHT HERE */}
                                <Menu.Item>{({ active }) => (
                                  <button 
                                    onClick={() => {
                                      if (!isProUser) {
                                        setIsUpgradeModalOpen(true);
                                      } else {
                                        setSelectedModel('Delofy Pro 6.0');
                                      }
                                    }} 
                                    className={`${active ? 'bg-gray-500/5' : ''} group flex flex-col w-full rounded-md px-2 py-1.5 text-left transition-colors`}
                                  >
                                    <div className="flex items-center justify-between w-full">
                                      <div className="flex items-center gap-1.5">
                                        <span className="text-xs font-medium text-[var(--text-primary)]">Delofy Pro 6.0</span>
                                        <span className="px-1 py-0.5 rounded text-[8px] font-bold bg-blue-500/10 text-blue-600 border border-blue-500/20">PRO</span>
                                      </div>
                                      {selectedModel === 'Delofy Pro 6.0' && <Sparkles size={12} className="text-blue-500" />}
                                    </div>
                                  </button>
                                )}</Menu.Item>

                              </Menu.Items>
                            </Transition>
                          </Menu>

                          <div className="flex items-center gap-1">
                              <button onClick={handleVoiceTyping} className={`p-1.5 rounded transition-colors ${isListening ? 'text-red-500 bg-red-500/10' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-gray-500/10'}`}><Mic size={14} /></button>
                              <button onClick={() => handleSend(prompt, false, true)} disabled={(!prompt.trim() && !uploadedFile) || isGenerating} className="p-1.5 bg-[var(--text-primary)] text-[var(--bg-secondary)] rounded hover:opacity-90 transition-opacity disabled:opacity-20 flex items-center justify-center">
                                {isGenerating ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                              </button>
                          </div>
                        </div>
                    </div>
                    
                    {/* Recents List */}
                    <div>
                        <h3 className="text-xs font-medium text-[var(--text-secondary)] mb-3">Recents</h3>
                        <div className="space-y-1">
                            {chatHistory.filter(c => c.project_id === activeProjectId).length === 0 ? (
                                <div className="text-xs text-[var(--text-secondary)] px-3 py-2">No active sessions in this project.</div>
                            ) : (
                            chatHistory.filter(c => c.project_id === activeProjectId).map(chat => (
                                <div 
                                    key={chat.id} 
                                    onClick={() => loadConversation(chat.id)}
                                    className="flex items-center justify-between p-3 rounded-xl hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer group"
                                >
                                    <span className={`text-sm text-[var(--text-primary)] font-medium ${chat.is_pinned ? 'text-blue-500' : ''}`}>{chat.is_pinned && '📌 '}{chat.title}</span>
                                    <Menu as="div" className="relative" onClick={e => e.stopPropagation()}>
                                        <Menu.Button className="p-1.5 bg-gray-200 dark:bg-gray-800 text-[var(--text-primary)] rounded-md opacity-0 group-hover:opacity-100 transition-opacity outline-none">
                                            <MoreHorizontal size={14} />
                                        </Menu.Button>
                                        <Transition enter="transition duration-100 ease-out" enterFrom="transform scale-95 opacity-0" enterTo="transform scale-100 opacity-100" leave="transition duration-75 ease-out" leaveFrom="transform scale-100 opacity-100" leaveTo="transform scale-95 opacity-0">
                                            <Menu.Items className="absolute right-0 top-full mt-1 w-48 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] shadow-2xl z-[150] p-1 focus:outline-none">
                                                <Menu.Item>{({active}) => <button onClick={(e) => { e.stopPropagation(); handleUpdateConversation(chat.id, { is_pinned: !chat.is_pinned }); }} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-primary)] flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs transition-colors`}><span>{chat.is_pinned ? 'Unpin' : 'Pin'}</span><span className="text-[9px] text-[var(--text-secondary)]">P</span></button>}</Menu.Item>
                                                <Menu.Item>{({active}) => <button onClick={(e) => { e.stopPropagation(); setEditingChatId(chat.id); setEditTitle(chat.title); }} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-primary)] flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs transition-colors`}><span>Rename</span><span className="text-[9px] text-[var(--text-secondary)]">R</span></button>}</Menu.Item>
                                                
                                                <Menu as="div" className="relative w-full">
                                                  <Menu.Button className="w-full text-left">
                                                      {({active}) => <button className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-primary)] flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs transition-colors`}><span>Change project</span><ChevronRight size={10} className="text-[var(--text-secondary)]"/></button>}
                                                  </Menu.Button>
                                                  <Menu.Items className="absolute right-full top-0 mr-1 w-40 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] shadow-2xl z-[200] p-1">
                                                      {projects.filter(p => p.id !== activeProjectId).map(p => (
                                                          <Menu.Item key={p.id}>{({active}) => <button onClick={(e) => { e.stopPropagation(); handleUpdateConversation(chat.id, { project_id: p.id }); }} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-primary)] flex w-full items-center rounded-md px-2 py-1.5 text-xs truncate transition-colors`}>{p.name}</button>}</Menu.Item>
                                                      ))}
                                                  </Menu.Items>
                                                </Menu>
                                                
                                                <Menu.Item>{({active}) => <button onClick={(e) => { e.stopPropagation(); handleUpdateConversation(chat.id, { remove_project: true }); }} className={`${active ? 'bg-gray-500/5' : ''} text-[var(--text-primary)] flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs transition-colors`}><span>Remove from project</span></button>}</Menu.Item>
                                                <div className="border-t border-[var(--border-color)] my-1"></div>
                                                <Menu.Item>{({active}) => <button onClick={(e) => handleDeleteChat(chat.id, e)} className={`${active ? 'bg-red-50 dark:bg-red-900/10' : ''} text-red-500 flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs transition-colors`}><span>Delete</span><span className="text-[9px] text-red-400">D</span></button>}</Menu.Item>
                                            </Menu.Items>
                                        </Transition>
                                    </Menu>
                                </div>
                            ))
                            )}
                        </div>
                    </div>
                </div>
             </div>
             
             {/* Right Context Sidebar */}
             <div className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-[var(--border-color)] bg-[var(--bg-primary)] flex flex-col p-4 sm:p-6 space-y-6 flex-shrink-0">
                
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[var(--text-primary)] font-medium text-sm">
                        <Code2 size={16} /> Instructions
                    </div>
                    <button onClick={() => { setProjectToEdit(projects.find(p => p.id === activeProjectId)); setIsEditProjectOpen(true); }} className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">Edit</button>
                </div>
                
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[var(--text-primary)] font-medium text-sm">
                        <FileCode2 size={16} /> Files
                    </div>
                    <input type="file" ref={projectContextFileRef} onChange={handleUploadProjectContext} className="hidden" />
                    <button onClick={() => projectContextFileRef.current?.click()} className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">Add</button>
                </div>
                
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[var(--text-primary)] font-medium text-sm">
                        <Library size={16} /> Memory
                    </div>
                    <button onClick={() => setIsProjectMemoryOpen(true)} className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">View</button>
                </div>

                <div className="pt-4 border-t border-[var(--border-color)] text-xs text-[var(--text-secondary)]">
                    Private workspace
                </div>

             </div>
          </div>
        )}

        {/* CONDITIONAL RENDER: ARTIFACTS DASHBOARD */}
        {activeView === 'artifacts' && (
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-8 fade-in bg-[var(--bg-primary)] custom-scrollbar">
            <div className="max-w-5xl mx-auto mt-2 sm:mt-4">
              
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h1 className="text-xl font-serif text-[var(--text-primary)] tracking-tight">Artifacts Library</h1>
                  <p className="text-xs text-[var(--text-secondary)] mt-1.5">Your centralized vault for code generated in the active conversation.</p>
                </div>
                <div className="flex items-center gap-2 bg-[var(--bg-secondary)] border border-[var(--border-color)] p-1 rounded-lg">
                   <button className="px-3 py-1.5 bg-gray-200/50 dark:bg-gray-800 rounded text-xs font-medium text-[var(--text-primary)] shadow-sm">Code</button>
                   <button className="px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]">Documents</button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                
                {getExtractedArtifacts().length === 0 ? (
                    <div className="col-span-full py-12 flex flex-col items-center justify-center text-[var(--text-secondary)]">
                        <FileCode2 size={40} className="mb-4 opacity-20" />
                        <p className="text-sm font-medium">No artifacts generated in this chat yet.</p>
                        <p className="text-[10px] mt-1">Ask the AI to generate some code to fill your vault.</p>
                    </div>
                ) : (
                    getExtractedArtifacts().map((artifact, i) => (
                        <div 
                            key={i}
                            onClick={() => setActiveCodePane(artifact as any)}
                            className="bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl p-5 hover:border-blue-500/50 dark:hover:border-blue-400/50 transition-colors cursor-pointer group shadow-sm flex flex-col h-40 hover:-translate-y-0.5 duration-200"
                        >
                            <div className="flex items-center gap-3 mb-3">
                                <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-500 flex-shrink-0">
                                    <Code2 size={16} />
                                </div>
                                <div className="flex-1 truncate">
                                    <h3 className="text-xs font-semibold text-[var(--text-primary)] truncate">{artifact.filename}</h3>
                                    <span className="text-[9px] uppercase tracking-wider text-gray-500 font-bold">{artifact.language}</span>
                                </div>
                            </div>
                            <div className="flex-1 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-lg p-2 overflow-hidden mb-3 relative">
                                <div className="absolute inset-0 bg-gradient-to-b from-transparent to-[var(--bg-primary)] z-10"></div>
                                <pre className="text-[8px] text-gray-500 font-mono leading-tight">{artifact.code.substring(0, 150)}...</pre>
                            </div>
                            <div className="flex items-center justify-between text-[9px] text-[var(--text-secondary)] font-medium">
                                <span>Current Chat</span>
                                <span className="flex items-center gap-1"><Maximize2 size={10} /> Open pane</span>
                            </div>
                        </div>
                    ))
                )}
              </div>

            </div>
          </div>
        )}

        </div>
        
        {/* RIGHT PANE (CODE VIEWER) */}
        {activeCodePane && (
          <div className="fixed md:relative inset-0 md:inset-auto z-[200] md:z-20 w-full md:w-[400px] lg:w-[500px] xl:w-[600px] flex-shrink-0 flex flex-col bg-[#0a0a0a] border-l border-white/5 shadow-2xl transition-all duration-300">
              <div className="h-12 flex items-center justify-between px-3 bg-[#111111] border-b border-white/5">
                  <div className="flex items-center gap-2">
                      <span className="font-mono text-gray-300 text-xs font-medium">{activeCodePane.filename}</span>
                      <span className="text-[9px] uppercase text-gray-500 font-bold tracking-wider px-1.5 py-0.5 bg-white/5 rounded">{activeCodePane.language}</span>
                  </div>
                  <div className="flex items-center gap-1">
                      <button onClick={copyCodeToClipboard} className="p-1 text-gray-400 hover:text-white hover:bg-white/10 rounded transition-colors flex items-center gap-1 text-[10px] font-medium">
                          {copiedCode ? <Check size={12} className="text-green-400" /> : <Copy size={12} />}
                          {copiedCode ? 'Copied!' : 'Copy'}
                      </button>
                      <div className="w-px h-3 bg-gray-700 mx-1"></div>
                      <button onClick={() => setActiveCodePane(null)} className="p-1 text-gray-400 hover:text-white hover:bg-red-500/20 rounded transition-colors">
                          <X size={14} />
                      </button>
                  </div>
              </div>
              <div className="flex-1 overflow-auto p-3 custom-scrollbar">
                  <pre className="text-[#d4d4d4] font-mono text-xs leading-relaxed whitespace-pre">
                      {activeCodePane.code}
                  </pre>
              </div>
          </div>
        )}
      </div>

      {/* TERMINAL PREVIEW MODAL */}
      {(previewOutput !== null || previewHtml !== null) && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            {previewHtml !== null ? (
                <div className="bg-white dark:bg-gray-900 w-[95vw] sm:w-full max-w-5xl h-[82vh] rounded-xl shadow-2xl border border-gray-700 flex flex-col overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-2 bg-gray-800 border-b border-gray-700">
                        <span className="text-xs font-mono text-blue-400 flex items-center gap-2"><Globe size={12} /> Live Visual Preview</span>
                        <button onClick={() => setPreviewHtml(null)} className="text-gray-400 hover:text-white transition-colors"><X size={14} /></button>
                    </div>
                    <iframe
                        title="Live Visual Preview"
                        srcDoc={previewHtml}
                        sandbox="allow-scripts allow-same-origin allow-modals allow-forms allow-popups"
                        className="w-full flex-1 bg-white border-0"
                    />
                </div>
            ) : (
                <div className="bg-gray-900 w-[95vw] sm:w-full max-w-2xl rounded-xl shadow-2xl border border-gray-700 flex flex-col overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-2 bg-gray-800 border-b border-gray-700">
                        <span className="text-xs font-mono text-green-400 flex items-center gap-2"><Monitor size={12} /> Execution Terminal</span>
                        <button onClick={() => setPreviewOutput(null)} className="text-gray-400 hover:text-white transition-colors"><X size={14} /></button>
                    </div>
                    <div className="p-3 bg-black min-h-[150px] max-h-[50vh] overflow-y-auto">
                        <pre className="text-green-500 font-mono text-xs whitespace-pre-wrap">{previewOutput}</pre>
                    </div>
                </div>
            )}
        </div>
      )}

      {/* SHARE MODAL UI */}
      {shareModal.isOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="bg-white dark:bg-gray-900 w-[95vw] sm:w-full max-w-sm rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-800 p-5 mx-4">
                <h3 className="text-base font-semibold text-[var(--text-primary)] mb-1">Share Chat</h3>
                <p className="text-xs text-[var(--text-secondary)] mb-4">Anyone with this link can view it.</p>
                <div className="flex items-center gap-2 bg-gray-100 dark:bg-gray-800 p-1.5 rounded-lg mb-4 border border-gray-200 dark:border-gray-700">
                    <input type="text" readOnly value={`${window.location.origin}/share/${shareModal.chatId}`} className="flex-1 bg-transparent text-xs text-[var(--text-primary)] outline-none px-2" />
                    <button onClick={copyShareLink} className="px-2 py-1.5 bg-blue-500 hover:bg-blue-600 text-white text-[10px] font-medium rounded transition-colors flex items-center gap-1">
                        {copySuccess ? <Check size={12}/> : <Copy size={12}/>}
                        {copySuccess ? 'Copied!' : 'Copy'}
                    </button>
                </div>
                <div className="flex justify-end">
                    <button onClick={() => setShareModal({isOpen: false, chatId: null, title: ''})} className="px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-gray-100 dark:hover:bg-gray-800 rounded transition-colors">Close</button>
                </div>
            </div>
        </div>
      )}

      {/* PREMIUM CHECKOUT MODAL */}
      {isUpgradeModalOpen && (
          <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
              <div className="bg-white dark:bg-gray-900 w-[95vw] sm:w-full max-w-md rounded-3xl shadow-2xl border border-gray-200 dark:border-gray-800 overflow-hidden">
                  <div className="bg-slate-800 p-5 text-white text-center relative">
                      <button onClick={() => setIsUpgradeModalOpen(false)} className="absolute top-3 right-3 text-white/70 hover:text-white transition-colors"><X size={16} /></button>
                      <Zap size={24} className="mx-auto mb-1" />
                      <h2 className="text-lg font-bold tracking-tight">Upgrade to Delofy AI Pro 6</h2>
                  </div>
                  <div className="p-5 space-y-4">
                      <div className="flex justify-center">
                          <div className="bg-gray-100 dark:bg-gray-800 p-1 rounded-lg flex gap-1">
                              <button onClick={() => setCurrency('USD')} className={`px-3 py-1 rounded-md text-xs font-medium transition ${currency === 'USD' ? 'bg-white dark:bg-gray-700 shadow-sm text-gray-900 dark:text-white' : 'text-gray-500'}`}>USD ($)</button>
                              <button onClick={() => setCurrency('GHS')} className={`px-3 py-1 rounded-md text-xs font-medium transition ${currency === 'GHS' ? 'bg-white dark:bg-gray-700 shadow-sm text-gray-900 dark:text-white' : 'text-gray-500'}`}>GHS (₵)</button>
                          </div>
                      </div>
                      <div className="border border-blue-100 dark:border-blue-900 bg-blue-50/50 dark:bg-blue-900/10 rounded-2xl p-3 text-center">
                          <span className="text-gray-500 text-[10px] font-medium uppercase tracking-wider">Total Due</span>
                          <div className="text-3xl font-extrabold text-gray-900 dark:text-white mt-1">{displayAmount}</div>
                      </div>
                      <ul className="space-y-1.5 text-[10px] text-gray-600 dark:text-gray-300">
                          <li className="flex items-center gap-2"><ShieldCheck size={12} className="text-green-500" /> 300 high-capacity requests per day</li>
                          <li className="flex items-center gap-2"><ShieldCheck size={12} className="text-green-500" /> Delofy Shield (100 fallback requests)</li>
                          <li className="flex items-center gap-2"><ShieldCheck size={12} className="text-green-500" /> Access to premium Delofy Claude agentic tools</li>
                      </ul>
                      <button onClick={handleUpgradePro} disabled={isProcessingPayment} className="w-full flex items-center justify-center gap-2 py-2.5 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-xl font-semibold text-xs hover:opacity-90 transition-opacity disabled:opacity-50">
                          {isProcessingPayment ? <Loader2 size={14} className="animate-spin" /> : <CreditCard size={14} />}
                          {isProcessingPayment ? 'Connecting...' : 'Secure Checkout'}
                      </button>
                      <p className="text-center text-[9px] text-gray-400">Secured by {activeGateway}.</p>
                  </div>
              </div>
          </div>
      )}
      
      <HelpCenter isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} currentUser={currentUser} />
      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} currentUser={currentUser} onUpgradeClick={() => setIsUpgradeModalOpen(true)} refreshUser={fetchUser}/>
      <CustomizeModal isOpen={isCustomizeOpen} onClose={() => setIsCustomizeOpen(false)} />
      <DesignSystemModal isOpen={isDesignSystemOpen} onClose={() => setIsDesignSystemOpen(false)} currentUser={currentUser} />

      {/* CREATE PROJECT MODAL */}
      {isCreateProjectOpen && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 fade-in">
          <div className="bg-[var(--bg-primary)] w-[95vw] sm:w-full max-w-lg rounded-2xl shadow-2xl border border-[var(--border-color)] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-color)]">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">Create a project</h2>
              <button onClick={() => setIsCreateProjectOpen(false)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"><X size={16}/></button>
            </div>
            <div className="p-6 space-y-5">
              <div>
                <label className="block text-xs font-medium text-[var(--text-primary)] mb-1.5">What are you working on?</label>
                <input 
                  type="text" 
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  className="w-full bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl px-3 py-2.5 text-base md:text-sm text-[var(--text-primary)] outline-none focus:border-blue-500 transition-colors"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-primary)] mb-1.5">What are you trying to achieve?</label>
                <textarea 
                  value={projectDescription}
                  onChange={(e) => setProjectDescription(e.target.value)}
                  placeholder="Describe your project, goals, subject, etc..."
                  className="w-full h-24 bg-[var(--bg-secondary)] border border-blue-200 dark:border-blue-900/50 rounded-xl px-3 py-2.5 text-base md:text-sm text-[var(--text-primary)] outline-none focus:border-blue-500 transition-colors resize-none shadow-[0_0_0_2px_rgba(59,130,246,0.1)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-primary)] mb-1.5">Context <span className="text-[var(--text-secondary)] font-normal">optional</span></label>
                <button onClick={() => alert("Save the project first, then add context files from the Project Dashboard!")} className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] px-2 py-1.5 rounded-lg transition-colors border border-transparent hover:border-[var(--border-color)]">
                  <Plus size={14}/> Add context
                </button>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[var(--border-color)] bg-[var(--bg-secondary)]">
              <button onClick={() => setIsCreateProjectOpen(false)} className="px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full transition-colors">Cancel</button>
              <button onClick={handleCreateProject} disabled={!newProjectName.trim()} className="px-5 py-2 bg-[var(--text-primary)] text-[var(--bg-primary)] text-xs font-semibold rounded-full hover:opacity-90 transition-opacity disabled:opacity-50">Create project</button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT PROJECT MODAL */}
      {isEditProjectOpen && projectToEdit && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 fade-in">
          <div className="bg-[var(--bg-primary)] w-[95vw] sm:w-full max-w-lg rounded-2xl shadow-2xl border border-[var(--border-color)] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-color)]">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">Edit project details</h2>
              <button onClick={() => { setIsEditProjectOpen(false); setProjectToEdit(null); }} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"><X size={16}/></button>
            </div>
            <div className="p-6 space-y-5">
              <div>
                <label className="block text-xs font-medium text-[var(--text-primary)] mb-1.5">Project name</label>
                <input 
                  type="text" 
                  value={projectToEdit.name}
                  onChange={(e) => setProjectToEdit({...projectToEdit, name: e.target.value})}
                  className="w-full bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl px-3 py-2.5 text-base md:text-sm text-[var(--text-primary)] outline-none focus:border-blue-500 transition-colors"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-primary)] mb-1.5">Instructions (What are you trying to achieve?)</label>
                <textarea 
                  value={projectToEdit.description || ''}
                  onChange={(e) => setProjectToEdit({...projectToEdit, description: e.target.value})}
                  placeholder="Describe your project, goals, subject, etc..."
                  className="w-full h-24 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl px-3 py-2.5 text-base md:text-sm text-[var(--text-primary)] outline-none focus:border-blue-500 transition-colors resize-none"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[var(--border-color)] bg-[var(--bg-secondary)]">
              <button onClick={() => { setIsEditProjectOpen(false); setProjectToEdit(null); }} className="px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full transition-colors">Cancel</button>
              <button onClick={async () => {
                  await handleUpdateProject(projectToEdit.id, { name: projectToEdit.name, description: projectToEdit.description });
                  setIsEditProjectOpen(false);
                  setProjectToEdit(null);
              }} className="px-5 py-2 bg-[var(--text-primary)] text-[var(--bg-primary)] text-xs font-semibold rounded-full hover:opacity-90 transition-opacity">Save changes</button>
            </div>
          </div>
        </div>
      )}

      {/* SELECT PROJECT MODAL */}
      {isSelectProjectOpen && chatToMove && (
        <div className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 fade-in">
          <div className="bg-[var(--bg-primary)] w-[95vw] sm:w-full max-w-sm rounded-2xl shadow-2xl border border-[var(--border-color)] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-color)]">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">Select Project</h2>
              <button onClick={() => { setIsSelectProjectOpen(false); setChatToMove(null); }} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"><X size={16}/></button>
            </div>
            <div className="p-2 max-h-64 overflow-y-auto custom-scrollbar">
              {projects.length === 0 ? (
                  <div className="p-4 text-center text-xs text-[var(--text-secondary)]">No projects available. Create one first.</div>
              ) : (
                  projects.map(p => (
                      <button 
                          key={p.id} 
                          onClick={() => {
                              handleUpdateConversation(chatToMove, { project_id: p.id });
                              setIsSelectProjectOpen(false);
                              setChatToMove(null);
                          }}
                          className="w-full flex items-center gap-3 p-3 hover:bg-[var(--bg-secondary)] rounded-lg transition-colors text-left"
                      >
                          <FolderKanban size={16} className="text-[var(--text-secondary)]" />
                          <span className="text-xs font-medium text-[var(--text-primary)] truncate">{p.name}</span>
                      </button>
                  ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* PROJECT MEMORY MODAL */}
      {isProjectMemoryOpen && activeProjectId && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 fade-in">
          <div className="bg-[var(--bg-primary)] w-[95vw] sm:w-full max-w-2xl rounded-2xl shadow-2xl border border-[var(--border-color)] flex flex-col overflow-hidden h-[70vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-color)]">
              <div className="flex items-center gap-2 text-[var(--text-primary)] font-semibold"><Library size={18} className="text-blue-500" /> Project Blueprint Memory</div>
              <button onClick={() => setIsProjectMemoryOpen(false)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"><X size={16}/></button>
            </div>
            <div className="p-6 flex-1 overflow-y-auto custom-scrollbar bg-[var(--bg-secondary)]">
                <pre className="text-xs text-[var(--text-primary)] whitespace-pre-wrap font-mono leading-relaxed">
                    {JSON.stringify(projects.find(p => p.id === activeProjectId)?.memory_summary || { status: "No memory blueprint generated yet. Chat more inside this project to generate context." }, null, 2)}
                </pre>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Workspace;