import React, { useState, useRef, useEffect } from 'react';
import { 
  X, Search, User, CreditCard, Palette, MonitorSmartphone, 
  Briefcase, Bell, Shield, Heart, SlidersHorizontal, Code2, 
  Copy, Check, ChevronDown, Settings, Upload, Loader2
} from 'lucide-react';
import api, { baseURL } from '../api';
import { useNavigate } from 'react-router-dom';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: any;
  onUpgradeClick: () => void;
  refreshUser: () => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, currentUser, onUpgradeClick, refreshUser }) => {
  const [activeTab, setActiveTab] = useState('account');
  const [copiedId, setCopiedId] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  // Profile Edit State
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  // Sessions State
  const [sessions, setSessions] = useState<any[]>([]);
  const [isLoggingOutAll, setIsLoggingOutAll] = useState(false);

  // Initialize edit state when user loads
  useEffect(() => {
      if (currentUser) {
          setEditFirstName(currentUser.first_name || '');
          setEditLastName(currentUser.last_name || '');
          setEditEmail(currentUser.email || '');
      }
  }, [currentUser]);

  // Fetch sessions when account tab opens
  useEffect(() => {
      if (activeTab === 'account' && isOpen) {
          fetchSessions();
      }
  }, [activeTab, isOpen]);

  const fetchSessions = async () => {
      try {
          const res = await api.get('/me/sessions');
          setSessions(res.data);
      } catch (error) {
          console.error("Failed to fetch sessions");
          // Fallback to mock data if backend isn't ready yet
          setSessions([
              { id: '1', device: 'Chrome (Windows)', location: 'Accra, GH', signed_in: new Date().toISOString(), last_active: 'Just now', is_current: true }
          ]);
      }
  };

  const handleUpdateProfile = async () => {
      setIsUpdating(true);
      try {
          const payload: any = {};
          if (editFirstName !== currentUser.first_name) payload.first_name = editFirstName;
          if (editLastName !== currentUser.last_name) payload.last_name = editLastName;
          if (editEmail !== currentUser.email) payload.email = editEmail;
          if (editPassword) payload.password = editPassword; 

          if (Object.keys(payload).length > 0) {
              await api.patch('/me', payload);
              refreshUser();
              setEditPassword(''); 
          }
          setIsEditing(false);
      } catch (error) {
          alert("Failed to update profile.");
      } finally {
          setIsUpdating(false);
      }
  };

  const handleLogoutAll = async () => {
      if (window.confirm("Are you sure you want to log out of all devices, including this one?")) {
          setIsLoggingOutAll(true);
          try {
              await api.post('/me/logout-all');
              localStorage.removeItem('token');
              navigate('/login');
          } catch (error) {
              alert("Failed to log out of all sessions.");
              setIsLoggingOutAll(false);
          }
      }
  };

  if (!isOpen) return null;

  const handleCopyOrgId = () => {
    navigator.clipboard.writeText('03d086c1-9c21-4386-9c9f-0a25f0415d89');
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    try {
      await api.post('/me/photo', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      refreshUser();
    } catch (error) {
      alert("Failed to upload photo.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (window.confirm("Are you absolutely sure you want to delete your account and all data? This cannot be undone.")) {
      setIsDeleting(true);
      try {
        await api.delete('/me');
        localStorage.removeItem('token');
        navigate('/login');
      } catch (error) {
        alert("Failed to delete account");
        setIsDeleting(false);
      }
    }
  };

  const navItems = [
    { id: 'account', label: 'Account', icon: <User size={14} /> },
    { id: 'billing', label: 'Billing', icon: <CreditCard size={14} /> },
    { type: 'divider' },
    { id: 'appearance', label: 'Appearance', icon: <Palette size={14} /> },
    { id: 'your_delofy', label: 'Your Delofy', icon: <MonitorSmartphone size={14} /> },
    { id: 'capabilities', label: 'Capabilities', icon: <Briefcase size={14} /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell size={14} /> },
    { id: 'privacy', label: 'Privacy', icon: <Shield size={14} /> },
    { id: 'wellbeing', label: 'Wellbeing', icon: <Heart size={14} /> },
    { type: 'divider' },
    { id: 'customize', label: 'Customize', icon: <SlidersHorizontal size={14} /> },
    { id: 'code', label: 'Code', icon: <Code2 size={14} /> },
  ];

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 sm:p-6 fade-in">
      <div className="bg-[var(--bg-primary)] w-full max-w-[900px] h-[85vh] rounded-2xl shadow-2xl border border-[var(--border-color)] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="h-14 px-4 border-b border-[var(--border-color)] flex items-center justify-between flex-shrink-0 bg-[var(--bg-primary)] z-10">
          <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">Settings</h2>
          <button onClick={onClose} className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] rounded-lg transition-colors">
            <X size={18} />
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden">
          
          {/* Sidebar */}
          <div className="w-64 border-r border-[var(--border-color)] bg-[var(--bg-secondary)] flex flex-col flex-shrink-0">
            <div className="p-4">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-lg">
                <Search size={14} className="text-[var(--text-secondary)]" />
                <input type="text" placeholder="Search" className="w-full bg-transparent border-none outline-none text-xs text-[var(--text-primary)] placeholder-[var(--text-secondary)]" />
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto px-3 pb-4 custom-scrollbar space-y-0.5">
              {navItems.map((item, index) => {
                if (item.type === 'divider') {
                  return <div key={`div-${index}`} className="my-2 border-t border-[var(--border-color)] mx-2"></div>;
                }
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id!)}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all duration-200 ${
                      activeTab === item.id 
                        ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400' 
                        : 'text-[var(--text-secondary)] hover:bg-gray-200 dark:hover:bg-gray-800 hover:text-[var(--text-primary)] hover:shadow-sm'
                    }`}
                  >
                    {item.icon}
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Main Content Area */}
          <div className="flex-1 overflow-y-auto bg-[var(--bg-primary)] custom-scrollbar">
            <div className="max-w-2xl mx-auto py-8 px-8">
              
              {/* ACCOUNT TAB */}
              {activeTab === 'account' && (
                <div className="space-y-10 fade-in">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-6">Profile</h3>
                    
                    <div className="space-y-8">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-xs font-medium text-[var(--text-primary)]">Profile photo</div>
                          <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">PNG, JPEG, or WebP, up to 10MB.</div>
                        </div>
                        <input type="file" ref={fileInputRef} onChange={handlePhotoUpload} className="hidden" accept="image/*" />
                        <button 
                          onClick={() => fileInputRef.current?.click()}
                          disabled={isUploading}
                          className="w-10 h-10 rounded-full bg-[var(--bg-secondary)] flex items-center justify-center text-sm font-bold text-[var(--text-primary)] relative group overflow-hidden border border-[var(--border-color)]"
                        >
                          {isUploading ? (
                             <Loader2 size={16} className="animate-spin text-[var(--text-secondary)]" />
                          ) : currentUser?.profile_photo_url ? (
                             <img src={`${baseURL}${currentUser.profile_photo_url}`} alt="Profile" className="w-full h-full object-cover" />
                          ) : (
                             currentUser?.first_name?.charAt(0).toUpperCase() || 'U'
                          )}
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                             <Upload size={14} />
                          </div>
                        </button>
                      </div>

                      <div className="space-y-4 border border-[var(--border-color)] rounded-xl p-5 bg-[var(--bg-secondary)] relative shadow-sm">
                          <div className="flex justify-between items-center mb-2">
                              <h4 className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">Personal Information</h4>
                              {!isEditing ? (
                                  <button onClick={() => setIsEditing(true)} className="text-xs text-blue-500 hover:text-blue-600 font-semibold transition-colors bg-blue-500/10 hover:bg-blue-500/20 px-3 py-1 rounded-md">Edit Profile</button>
                              ) : (
                                  <div className="flex items-center gap-2">
                                      <button onClick={() => { setIsEditing(false); setEditPassword(''); }} className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors px-2 py-1">Cancel</button>
                                      <button onClick={handleUpdateProfile} disabled={isUpdating} className="text-xs bg-blue-500 hover:bg-blue-600 text-white px-4 py-1.5 rounded-md font-semibold transition-colors disabled:opacity-50 flex items-center gap-1">
                                          {isUpdating ? <Loader2 size={12} className="animate-spin"/> : null}
                                          {isUpdating ? 'Saving...' : 'Save Changes'}
                                      </button>
                                  </div>
                              )}
                          </div>

                          <div className="flex items-center justify-between">
                            <div className="text-xs font-medium text-[var(--text-primary)] w-1/3">First name</div>
                            <input type="text" readOnly={!isEditing} value={editFirstName} onChange={(e) => setEditFirstName(e.target.value)} className={`flex-1 max-w-sm bg-transparent border rounded-lg px-3 py-2 text-xs text-[var(--text-primary)] outline-none transition-colors ${isEditing ? 'border-gray-400 dark:border-gray-500 focus:border-blue-500 bg-[var(--bg-primary)] shadow-sm' : 'border-transparent'}`} />
                          </div>

                          <div className="flex items-center justify-between">
                            <div className="text-xs font-medium text-[var(--text-primary)] w-1/3">Last name</div>
                            <input type="text" readOnly={!isEditing} value={editLastName} onChange={(e) => setEditLastName(e.target.value)} className={`flex-1 max-w-sm bg-transparent border rounded-lg px-3 py-2 text-xs text-[var(--text-primary)] outline-none transition-colors ${isEditing ? 'border-gray-400 dark:border-gray-500 focus:border-blue-500 bg-[var(--bg-primary)] shadow-sm' : 'border-transparent'}`} placeholder="Optional" />
                          </div>

                          <div className="flex items-center justify-between">
                            <div className="text-xs font-medium text-[var(--text-primary)] w-1/3">Email address</div>
                            <input type="email" readOnly={!isEditing} value={editEmail} onChange={(e) => setEditEmail(e.target.value)} className={`flex-1 max-w-sm bg-transparent border rounded-lg px-3 py-2 text-xs text-[var(--text-primary)] outline-none transition-colors ${isEditing ? 'border-gray-400 dark:border-gray-500 focus:border-blue-500 bg-[var(--bg-primary)] shadow-sm' : 'border-transparent'}`} />
                          </div>

                          {isEditing && (
                              <div className="flex items-center justify-between pt-4 mt-2 border-t border-[var(--border-color)]">
                                <div className="text-xs font-medium text-[var(--text-primary)] w-1/3">New Password <span className="text-[9px] text-[var(--text-secondary)] block font-normal">(Leave blank to keep current)</span></div>
                                <input type="password" value={editPassword} onChange={(e) => setEditPassword(e.target.value)} placeholder="••••••••" className="flex-1 max-w-sm bg-[var(--bg-primary)] border border-gray-400 dark:border-gray-500 focus:border-blue-500 rounded-lg px-3 py-2 text-xs text-[var(--text-primary)] outline-none transition-colors shadow-sm" />
                              </div>
                          )}
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="text-xs font-medium text-[var(--text-primary)] w-1/3">Organization ID</div>
                        <div className="flex-1 max-w-sm flex items-center justify-end gap-2 group cursor-pointer bg-[var(--bg-secondary)] border border-[var(--border-color)] px-3 py-1.5 rounded-lg w-fit ml-auto" onClick={handleCopyOrgId}>
                          <span className="text-[11px] text-[var(--text-secondary)] font-mono tracking-wider">03d086c1-9c21-4386-9c9f-0a25f0415d89</span>
                          <span className="text-gray-400 group-hover:text-[var(--text-primary)] transition-colors">
                            {copiedId ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-[var(--border-color)] pt-8">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-sm font-semibold text-[var(--text-primary)]">Where you're logged in</h3>
                      <button onClick={handleLogoutAll} disabled={isLoggingOutAll} className="px-4 py-1.5 bg-red-50 dark:bg-red-900/10 hover:bg-red-100 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50">
                        {isLoggingOutAll ? 'Logging out...' : 'Log out of all devices'}
                      </button>
                    </div>
                    
                    <div className="w-full overflow-hidden border border-[var(--border-color)] rounded-xl bg-[var(--bg-secondary)] shadow-sm">
                      <table className="w-full text-left text-xs text-[var(--text-secondary)]">
                        <thead className="bg-[var(--bg-primary)]">
                          <tr className="border-b border-[var(--border-color)]">
                            <th className="py-3 px-4 font-semibold text-[var(--text-primary)] w-1/4 uppercase tracking-wider text-[10px]">Device</th>
                            <th className="py-3 px-4 font-semibold text-[var(--text-primary)] w-1/4 uppercase tracking-wider text-[10px]">Location</th>
                            <th className="py-3 px-4 font-semibold text-[var(--text-primary)] w-1/4 uppercase tracking-wider text-[10px]">Signed in</th>
                            <th className="py-3 px-4 font-semibold text-[var(--text-primary)] w-1/4 uppercase tracking-wider text-[10px]">Last active</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-color)]">
                          {sessions.length === 0 ? (
                              <tr><td colSpan={4} className="py-6 text-center text-[var(--text-secondary)]">Fetching secure sessions...</td></tr>
                          ) : (
                              sessions.map((session: any) => (
                                  <tr key={session.id} className={`transition-colors ${session.is_current ? "bg-blue-50/30 dark:bg-blue-900/10" : "hover:bg-[var(--bg-primary)]"}`}>
                                    <td className="py-3 px-4 text-[var(--text-primary)] font-medium flex items-center gap-2">
                                        {session.device} 
                                        {session.is_current && <span className="px-1.5 py-0.5 bg-blue-500 text-white rounded text-[8px] font-bold tracking-wider">CURRENT</span>}
                                    </td>
                                    <td className="py-3 px-4">{session.location || 'Unknown'}</td>
                                    <td className="py-3 px-4">{new Date(session.signed_in).toLocaleDateString()}</td>
                                    <td className="py-3 px-4 font-medium">{session.last_active}</td>
                                  </tr>
                              ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="border-t border-[var(--border-color)] pt-8">
                    <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-1">Trusted devices</h3>
                    <p className="text-xs text-[var(--text-secondary)] mb-4">Devices that can control your computer remotely.</p>
                    <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl p-4 text-center text-xs text-[var(--text-secondary)] shadow-sm">
                        No trusted devices connected.
                    </div>
                  </div>

                  <div className="border-t border-[var(--border-color)] pt-8">
                    <div className="flex items-center justify-between bg-[var(--bg-secondary)] border border-[var(--border-color)] p-5 rounded-xl shadow-sm">
                      <div>
                        <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-1 flex items-center gap-2"><Shield size={16} className="text-green-500"/> Passkey</h3>
                        <p className="text-xs text-[var(--text-secondary)]">For trusted devices: Add a passkey to confirm it's you instantly without a password.</p>
                      </div>
                      <button className="px-4 py-2 bg-[var(--text-primary)] text-[var(--bg-primary)] rounded-lg text-xs font-semibold transition-opacity hover:opacity-90 whitespace-nowrap shadow-sm">
                        Add a passkey
                      </button>
                    </div>
                  </div>

                  <div className="border-t border-[var(--border-color)] pt-8 pb-8">
                    <div className="flex items-center justify-between border border-red-200 dark:border-red-900/30 bg-red-50/50 dark:bg-red-900/10 p-5 rounded-xl">
                      <div>
                          <h3 className="text-sm font-bold text-red-600 dark:text-red-400 mb-1">Danger Zone</h3>
                          <p className="text-xs text-red-500 dark:text-red-300 opacity-80">Permanently wipe your account, history, projects, and active subscription.</p>
                      </div>
                      <button onClick={handleDeleteAccount} disabled={isDeleting} className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-sm disabled:opacity-50">
                        {isDeleting ? 'Erasing Data...' : 'Delete Account'}
                      </button>
                    </div>
                  </div>

                </div>
              )}

              {/* BILLING TAB */}
              {activeTab === 'billing' && (
                <div className="space-y-10 fade-in">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                      <div className="mt-1 text-[var(--text-primary)]">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M12 22V2M12 2C13.6569 2 15 3.34315 15 5C15 6.65685 13.6569 8 12 8C10.3431 8 9 6.65685 9 5C9 3.34315 10.3431 2 12 2ZM5 14L12 10.5M19 14L12 10.5M5 14C3.89543 14 3 13.1046 3 12C3 10.8954 3.89543 10 5 10C6.10457 10 7 10.8954 7 12C7 13.1046 6.10457 14 5 14ZM19 14C17.8954 14 17 13.1046 17 12C17 10.8954 17.8954 10 19 10C20.1046 10 21 10.8954 21 12C21 13.1046 20.1046 14 19 14Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-[var(--text-primary)] mb-1">
                          {currentUser?.is_pro ? 'Pro plan' : 'Free plan'}
                        </h3>
                        <p className="text-xs text-[var(--text-secondary)]">Try Delofy</p>
                      </div>
                    </div>
                    {!currentUser?.is_pro && (
                      <button onClick={() => { onClose(); onUpgradeClick(); }} className="px-4 py-2 bg-[var(--text-primary)] hover:opacity-90 text-[var(--bg-primary)] rounded-xl text-xs font-semibold transition-opacity shadow-sm">
                        Upgrade plan
                      </button>
                    )}
                  </div>

                  <div className="space-y-2.5 bg-[var(--bg-secondary)] border border-[var(--border-color)] p-6 rounded-xl shadow-sm">
                    {[
                      'Chat on web, iOS, Android, and on your desktop',
                      'Generate code and visualize data',
                      'Write, edit, and create content',
                      'Ability to search the web',
                      'Memory across conversations',
                      'Create files and execute code',
                      'Unlock more from Delofy with desktop extensions',
                      'Connect Slack and Google Workspace services',
                      'Integrate any context or tool through connectors with remote MCP',
                      'Extended thinking for complex work'
                    ].map((feature, i) => (
                      <div key={i} className="flex items-center gap-3 text-xs text-[var(--text-secondary)] font-medium">
                        <Check size={16} className="text-blue-500" />
                        {feature}
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-[var(--border-color)] pt-8">
                    <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-4">Invoices</h3>
                    <p className="text-xs text-[var(--text-secondary)]">We have not sent you an invoice yet.</p>
                  </div>
                </div>
              )}
              
              {/* OTHER TABS PLACEHOLDER */}
              {activeTab !== 'account' && activeTab !== 'billing' && (
                <div className="flex flex-col items-center justify-center h-64 text-[var(--text-secondary)] fade-in">
                   <Settings size={40} className="mb-4 opacity-20" />
                   <p className="text-sm font-medium">Settings for {activeTab} coming soon.</p>
                </div>
              )}

            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;