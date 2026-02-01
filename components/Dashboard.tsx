
import React, { useState, useEffect, useRef } from 'react';
import { 
  LayoutDashboard, Users, Calendar, Settings, Plus, Clock, CheckCircle2, 
  Target, Cpu, Sparkles, Send, Loader2, FileText, ShieldAlert, 
  CheckCircle, Trash2, ListTodo, Hammer, ClipboardList, Menu, X, Rocket,
  AlertCircle, Briefcase, ChevronRight, Boxes, MessageSquare
} from 'lucide-react';
import { UserProfile, UserRole, Project, AttendanceRecord, MeetingNote, UserStatus, SessionTask, Team, ChatMessage } from '../types';
import { hubService } from '../services/hubService';
import { GoogleGenAI } from "@google/genai";
import AdminPanel from './AdminPanel';

interface DashboardProps {
  user: UserProfile;
}

const Dashboard: React.FC<DashboardProps> = ({ user }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'projects' | 'attendance' | 'meetings' | 'chat' | 'ai-assistant' | 'admin'>('overview');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  const [projects, setProjects] = useState<Project[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [meetingNotes, setMeetingNotes] = useState<MeetingNote[]>([]);
  const [sessionTasks, setSessionTasks] = useState<SessionTask[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [allTeams, setAllTeams] = useState<Team[]>([]);
  const [pendingUsers, setPendingUsers] = useState<UserProfile[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  
  // My Team Logic
  const myTeam = allTeams.find(t => t.members.includes(user.uid));
  const myTeammates = myTeam ? allUsers.filter(u => myTeam.members.includes(u.uid) && u.uid !== user.uid) : [];

  // Chat Logic
  const [chatInput, setChatInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeTab === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, activeTab]);

  useEffect(() => {
    const unsubProjects = hubService.listenToProjects(setProjects);
    const unsubMeetings = hubService.listenToMeetings(setMeetingNotes);
    const unsubAttendance = hubService.listenToAttendance(setAttendanceRecords);
    const unsubPending = hubService.listenToPendingUsers(setPendingUsers);
    const unsubTasks = hubService.listenToTasks(setSessionTasks);
    const unsubTeams = hubService.listenToTeams(setAllTeams);
    const unsubUsers = hubService.listenToAllUsers(setAllUsers);
    const unsubMessages = hubService.listenToMessages(setMessages);

    return () => {
      unsubProjects(); unsubMeetings(); unsubAttendance(); unsubPending(); unsubUsers(); unsubTasks(); unsubTeams(); unsubMessages();
    };
  }, [user.role]);

  const handleSendChatMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const text = chatInput;
    setChatInput('');
    await hubService.sendMessage(text, user);
  };

  // AI Logic
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  
  const [isAddingProject, setIsAddingProject] = useState(false);

  const handleAiAsk = async () => {
    if (!aiPrompt.trim()) return;
    setIsAiLoading(true);
    setAiResponse('');
    try {
      // Corrected: Initializing GoogleGenAI with named parameter apiKey as per guidelines
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      // Corrected: Used 'gemini-3-pro-preview' as the model name for complex mechatronics tasks
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: aiPrompt,
        config: { systemInstruction: "You are an expert mechatronics engineering assistant. Help engineers with hardware, code, and mechanical design. Be technical and concise." }
      });
      // Corrected: Using .text property directly as it is not a method
      setAiResponse(response.text || 'No response generated.');
    } catch (err) {
      setAiResponse('Error contacting the Hub Brain node.');
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    await hubService.addSessionTask(newTaskTitle, newTaskDesc);
    setNewTaskTitle('');
    setNewTaskDesc('');
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const form = e.target as HTMLFormElement;
      const name = (form.elements.namedItem('name') as HTMLInputElement).value;
      const desc = (form.elements.namedItem('desc') as HTMLTextAreaElement).value;
      await hubService.createProject(name, desc);
      setIsAddingProject(false);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const myAttendance = attendanceRecords.filter(a => a.userId === user.uid);
  const attendanceRate = myAttendance.length > 0 ? (myAttendance.filter(a => a.status === 'present').length / myAttendance.length * 100).toFixed(0) : '0';

  const navItems = [
    { id: 'overview', icon: LayoutDashboard, label: 'Overview' },
    { id: 'projects', icon: Target, label: 'Projects' },
    { id: 'chat', icon: MessageSquare, label: 'Hub Chat' },
    { id: 'attendance', icon: ClipboardList, label: 'Attendance' },
    { id: 'meetings', icon: ListTodo, label: 'Session Agenda' },
    { id: 'ai-assistant', icon: Sparkles, label: 'Engineering AI' },
  ];
  if (user.role === UserRole.ADMIN) navItems.push({ id: 'admin', icon: ShieldAlert, label: 'Admin Terminal' });

  const isAdminOrStaff = user.role === UserRole.ADMIN || user.role === UserRole.SECRETARY;

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-6">
        <div className="flex items-center justify-between mb-10">
          <div className="flex items-center space-x-3 text-blue-500 font-bold text-2xl font-heading tracking-tight">
            <Cpu className="w-8 h-8 animate-pulse" />
            <span>M-HUB</span>
          </div>
          <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden p-2 text-slate-400 hover:text-white transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>
        <nav className="space-y-1.5">
          {navItems.map(item => (
            <button 
              key={item.id} 
              onClick={() => {
                setActiveTab(item.id as any);
                setIsSidebarOpen(false);
              }} 
              className={`w-full flex items-center space-x-3 px-4 py-3.5 rounded-xl transition-all duration-200 group ${activeTab === item.id ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
            >
              <item.icon className={`w-5 h-5 transition-transform group-hover:scale-110 ${activeTab === item.id ? 'text-white' : 'text-slate-500 group-hover:text-blue-400'}`} />
              <span className="font-semibold text-sm">{item.label}</span>
            </button>
          ))}
        </nav>
      </div>
      <div className="mt-auto p-6 border-t border-white/5 bg-slate-900/20">
        <div className="flex items-center space-x-3 mb-5">
          <div className="w-10 h-10 rounded-full tech-gradient flex items-center justify-center font-bold text-white border border-white/10">
            {user.fullName.charAt(0)}
          </div>
          <div className="overflow-hidden text-left">
            <p className="text-sm font-bold text-slate-200 truncate">{user.fullName}</p>
            <p className="text-[10px] text-blue-400 font-bold uppercase tracking-widest">{user.role}</p>
          </div>
        </div>
        <button onClick={() => hubService.logout().then(() => window.location.reload())} className="w-full flex items-center justify-center space-x-2 py-2.5 text-[10px] font-bold text-red-400 hover:text-white hover:bg-red-500/10 border border-red-500/20 rounded-xl transition-all uppercase tracking-[0.2em]">
          <span>Exit System</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-950">
      {isSidebarOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-40 lg:hidden" onClick={() => setIsSidebarOpen(false)} />
      )}

      <aside className={`fixed lg:static inset-y-0 left-0 w-72 glass border-r border-white/5 z-50 transform transition-transform duration-300 ease-in-out lg:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <SidebarContent />
      </aside>

      <div className="flex-1 flex flex-col min-w-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-slate-950">
        <header className="lg:hidden flex items-center justify-between p-4 glass border-b border-white/5 z-30">
          <div className="flex items-center space-x-3 text-blue-500 font-bold font-heading">
            <Cpu className="w-6 h-6" />
            <span className="tracking-tight">M-HUB</span>
          </div>
          <button onClick={() => setIsSidebarOpen(true)} className="p-2 text-slate-300 bg-white/5 rounded-lg border border-white/10">
            <Menu className="w-6 h-6" />
          </button>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-8 lg:p-10 custom-scrollbar">
          {activeTab === 'overview' && (
            <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 text-left">
               <header className="flex flex-col md:flex-row md:justify-between md:items-end gap-6">
                <div>
                  <h2 className="text-3xl md:text-5xl font-bold font-heading mb-2 tracking-tight">Terminal Overview</h2>
                  <p className="text-slate-500 text-sm md:text-lg font-medium">Authenticating Node <span className="text-blue-500 font-mono">192.168.1.HUB</span> • Operative: <span className="text-slate-300 font-bold">{user.fullName}</span></p>
                </div>
              </header>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  { label: 'Project Nodes', value: projects.length, icon: Target, color: 'text-blue-400', bg: 'bg-blue-500/10' },
                  { label: 'Attendance', value: `${attendanceRate}%`, icon: Clock, color: 'text-green-400', bg: 'bg-green-500/10' },
                  { label: 'Active Tasks', value: sessionTasks.filter(t => t.status === 'pending').length, icon: ListTodo, color: 'text-purple-400', bg: 'bg-purple-500/10' },
                  { label: 'Squad Nodes', value: allTeams.length, icon: Boxes, color: 'text-orange-400', bg: 'bg-orange-500/10' }
                ].map((stat, i) => (
                  <div key={i} className="glass p-6 rounded-3xl border border-white/5 hover:bg-white/10 transition-all group">
                    <div className={`p-3 w-fit rounded-2xl ${stat.bg} ${stat.color} mb-5 group-hover:scale-110 transition-transform`}><stat.icon className="w-6 h-6" /></div>
                    <p className="text-3xl md:text-4xl font-bold mb-1 tracking-tighter text-slate-100">{stat.value}</p>
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.2em]">{stat.label}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                 <div className="lg:col-span-2 space-y-8">
                   {/* Active Squad Card */}
                   <div className={`glass p-8 md:p-10 rounded-[2.5rem] border-2 transition-all relative overflow-hidden ${myTeam ? 'border-purple-500/20' : 'border-white/5 opacity-50'}`}>
                    {myTeam ? (
                      <div className="relative z-10">
                        <div className="flex items-center space-x-2 text-purple-400 text-[10px] font-bold uppercase tracking-[0.3em] mb-4">
                          <Boxes className="w-3 h-3 animate-pulse" />
                          <span>My Active Squad</span>
                        </div>
                        <h3 className="text-2xl md:text-4xl font-bold mb-4 tracking-tight text-white">{myTeam.name}</h3>
                        
                        <div className="p-4 bg-purple-600/10 rounded-2xl border border-purple-500/20 mb-8 max-w-xl">
                           <p className="text-[10px] font-bold text-purple-400 uppercase tracking-widest mb-1">Current Directive:</p>
                           <p className="text-lg text-slate-200 font-medium leading-relaxed">{myTeam.activeTask}</p>
                        </div>

                        <div className="space-y-4">
                          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Teammates Synchronized:</p>
                          <div className="flex flex-wrap gap-3">
                            {myTeammates.length > 0 ? myTeammates.map(tm => (
                              <div key={tm.uid} className="flex items-center space-x-2 bg-white/5 px-4 py-2 rounded-xl border border-white/5">
                                 <div className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center text-[10px] font-bold text-purple-400">{tm.fullName.charAt(0)}</div>
                                 <span className="text-xs font-bold text-slate-300">{tm.fullName}</span>
                              </div>
                            )) : (
                              <p className="text-xs text-slate-600 italic">No other members in this squad node.</p>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-16 opacity-30">
                        <Boxes className="w-16 h-16 mb-4" />
                        <p className="font-bold uppercase text-xs tracking-[0.4em]">No Active Squad Assignment</p>
                      </div>
                    )}
                  </div>
                 </div>
                 <div className="space-y-6">
                    <div className="glass p-8 rounded-[2.5rem] border border-white/10 text-left">
                        <h3 className="text-xl font-bold mb-6 flex items-center text-blue-400"><MessageSquare className="w-5 h-5 mr-3" /> Latest Intel</h3>
                        <div className="space-y-4 max-h-64 overflow-y-auto custom-scrollbar pr-2">
                           {messages.length === 0 ? (
                             <p className="text-xs text-slate-600 italic">No communication logs recorded.</p>
                           ) : messages.slice(-5).map(m => (
                             <div key={m.id} className="p-3 bg-white/5 rounded-xl border border-white/5">
                                <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-1">{m.userName}</p>
                                <p className="text-xs text-slate-300 line-clamp-2">{m.text}</p>
                             </div>
                           ))}
                        </div>
                        <button onClick={() => setActiveTab('chat')} className="w-full mt-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all shadow-lg">Enter Nexus Chat</button>
                    </div>
                 </div>
              </div>
            </div>
          )}

          {activeTab === 'chat' && (
            <div className="h-full flex flex-col space-y-6 animate-in fade-in duration-500 text-left">
               <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                 <div>
                    <h2 className="text-3xl font-bold font-heading text-white">Nexus Communication</h2>
                    <p className="text-slate-500 text-xs font-bold uppercase tracking-widest">Global Hub Thread • Real-time Feed</p>
                 </div>
               </header>

               <div className="flex-1 glass rounded-[2.5rem] border border-white/10 flex flex-col overflow-hidden relative shadow-2xl">
                  <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 custom-scrollbar">
                     {messages.map((m, idx) => {
                       const isMe = m.userId === user.uid;
                       return (
                         <div key={m.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} animate-in slide-in-from-bottom-2`}>
                            <div className={`flex items-center space-x-2 mb-1 px-2`}>
                               {!isMe && <span className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">{m.userName}</span>}
                               <span className="text-[8px] text-slate-600 font-bold uppercase">{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                            <div className={`max-w-[80%] md:max-w-[60%] p-4 rounded-2xl shadow-xl text-sm leading-relaxed ${isMe ? 'bg-blue-600 text-white rounded-tr-none' : 'bg-slate-900 border border-white/5 text-slate-200 rounded-tl-none'}`}>
                               {m.text}
                            </div>
                         </div>
                       );
                     })}
                     <div ref={chatEndRef} />
                  </div>
                  
                  <form onSubmit={handleSendChatMessage} className="p-6 border-t border-white/5 bg-slate-900/30 flex gap-4">
                     <input 
                       value={chatInput} 
                       onChange={e => setChatInput(e.target.value)} 
                       placeholder="Transmit message to Hub..." 
                       className="flex-1 bg-slate-950 border border-white/10 rounded-2xl px-6 py-4 focus:border-blue-500 outline-none text-white text-sm shadow-inner transition-all focus:ring-4 focus:ring-blue-500/5" 
                     />
                     <button type="submit" disabled={!chatInput.trim()} className="bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-600 px-8 py-4 rounded-2xl font-bold transition-all shadow-xl active:scale-95 flex items-center group">
                        <Send className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                     </button>
                  </form>
               </div>
            </div>
          )}

          {activeTab === 'projects' && (
            <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500 text-left">
               <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                  <h2 className="text-3xl md:text-5xl font-bold font-heading mb-3 tracking-tight">Project Nodes</h2>
                  <p className="text-slate-500 text-sm md:text-lg">Mechanical & Electronic Build Protocol.</p>
                </div>
                {isAdminOrStaff && !isAddingProject && (
                  <button onClick={() => setIsAddingProject(true)} className="bg-blue-600 hover:bg-blue-500 px-8 py-4 rounded-2xl font-bold flex items-center justify-center space-x-3 shadow-xl transition-all active:scale-95">
                    <Plus className="w-5 h-5" />
                    <span>Deploy Node</span>
                  </button>
                )}
              </div>

              {isAddingProject && (
                <div className="glass p-8 md:p-10 rounded-[3rem] border-2 border-blue-500/30 animate-in zoom-in duration-300 relative shadow-2xl">
                  <button onClick={() => setIsAddingProject(false)} className="absolute top-6 right-6 p-2 text-slate-500 hover:text-white transition-colors">
                    <X className="w-6 h-6" />
                  </button>
                  <form onSubmit={handleCreateProject} className="space-y-6">
                     <div className="space-y-2">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-2">Designation</label>
                        <input name="name" required placeholder="Project Name..." className="w-full bg-slate-900 border border-white/10 rounded-xl px-5 py-4 focus:border-blue-500 outline-none text-white shadow-inner" />
                     </div>
                     <div className="space-y-2">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-2">Objective Scope</label>
                        <textarea name="desc" required placeholder="Technical details..." className="w-full bg-slate-900 border border-white/10 rounded-xl px-5 py-4 h-32 focus:border-blue-500 outline-none resize-none text-white shadow-inner" />
                     </div>
                     <button type="submit" className="w-full bg-blue-600 py-4 rounded-xl font-bold hover:bg-blue-500 transition-all shadow-xl flex items-center justify-center space-x-2">
                       <Rocket className="w-5 h-5" />
                       <span className="uppercase tracking-widest text-[10px]">Initialize Build</span>
                     </button>
                  </form>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                 {projects.map(proj => (
                   <div key={proj.id} className="glass p-8 rounded-[2.5rem] border border-white/5 hover:border-blue-500/30 transition-all flex flex-col group relative overflow-hidden">
                      <div className="relative z-10 flex flex-col h-full">
                        <div className="flex justify-between items-start mb-6">
                          <h3 className="text-2xl font-bold text-white tracking-tight">{proj.name}</h3>
                          {isAdminOrStaff && (
                            <button onClick={() => hubService.updateProject(proj.id, { level: Math.min(5, proj.level + 1) })} className="p-3 bg-white/5 rounded-xl hover:bg-blue-600 transition-all"><Hammer className="w-5 h-5" /></button>
                          )}
                        </div>
                        <p className="text-slate-400 text-sm mb-8 leading-relaxed line-clamp-3">{proj.description}</p>
                        <div className="mt-auto space-y-4">
                           <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-slate-500">
                             <span>Build Level</span>
                             <span className="text-blue-400">{proj.level}/5</span>
                           </div>
                           <div className="flex gap-1.5 h-1.5">
                             {[1,2,3,4,5].map(s => (
                               <div key={s} className={`flex-1 rounded-full ${proj.level >= s ? 'bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.6)]' : 'bg-slate-900'}`} />
                             ))}
                           </div>
                        </div>
                      </div>
                   </div>
                 ))}
              </div>
            </div>
          )}

          {activeTab === 'attendance' && (
            <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500 text-left">
               <header>
                <h2 className="text-3xl md:text-5xl font-bold font-heading mb-2 tracking-tight">Access Registry</h2>
                <p className="text-slate-500 text-sm md:text-lg">Operative synchronization protocol logs.</p>
              </header>
              
              {isAdminOrStaff ? (
                <div className="glass rounded-[2.5rem] overflow-hidden border border-white/10 shadow-2xl">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-white/5 border-b border-white/10 text-left text-[10px] font-bold uppercase tracking-widest text-slate-500">
                        <th className="px-8 py-5">Operative</th>
                        <th className="px-8 py-5 text-center">Auth Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {allUsers.map(member => (
                        <tr key={member.uid} className="hover:bg-white/5 transition-colors">
                          <td className="px-8 py-5">
                            <div className="flex items-center space-x-3">
                              <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-400 font-bold border border-blue-500/20 text-xs">{member.fullName.charAt(0)}</div>
                              <span className="font-bold text-slate-100">{member.fullName}</span>
                            </div>
                          </td>
                          <td className="px-8 py-5 flex justify-center space-x-2">
                             <button onClick={() => hubService.recordAttendance(member.uid, member.fullName, 'present')} className="px-4 py-2 bg-green-500/10 text-green-400 border border-green-500/20 rounded-lg text-[10px] font-bold uppercase tracking-widest hover:bg-green-600 hover:text-white transition-all">Present</button>
                             <button onClick={() => hubService.recordAttendance(member.uid, member.fullName, 'absent')} className="px-4 py-2 bg-red-500/10 text-red-400 border border-red-500/20 rounded-lg text-[10px] font-bold uppercase tracking-widest hover:bg-red-600 hover:text-white transition-all">Absent</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="glass p-8 rounded-[2.5rem] max-w-xl mx-auto border border-white/10 shadow-xl">
                  <h3 className="text-xl font-bold mb-8 flex items-center text-slate-100"><Clock className="w-5 h-5 mr-3 text-blue-400" /> My Access Logs</h3>
                  <div className="space-y-3">
                    {myAttendance.map(rec => (
                      <div key={rec.id} className="flex justify-between items-center p-5 bg-white/5 rounded-2xl border border-white/5">
                        <span className="font-bold text-slate-400 text-sm">{rec.date}</span>
                        <span className={`text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-lg border ${rec.status === 'present' ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'}`}>{rec.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'ai-assistant' && (
            <div className="h-full max-w-5xl mx-auto flex flex-col space-y-8 animate-in fade-in duration-500 text-left">
              <header>
                <h2 className="text-3xl md:text-5xl font-bold font-heading mb-2 tracking-tight text-white">Hub Brain Node</h2>
                <p className="text-slate-500 text-sm md:text-lg">MUGANGA AI Pro Mechatronics Logic Engine.</p>
              </header>
              <div className="flex-1 glass rounded-[3rem] p-6 md:p-10 flex flex-col overflow-hidden border-2 border-blue-500/10 shadow-2xl">
                 <div className="flex-1 overflow-y-auto mb-8 pr-4 custom-scrollbar space-y-6">
                   {aiResponse ? (
                     <div className="bg-blue-500/5 p-8 rounded-[2rem] border border-blue-500/10 relative animate-in slide-in-from-bottom-4">
                       <p className="text-blue-400 text-[10px] font-bold uppercase tracking-[0.4em] mb-4 flex items-center"><Sparkles className="w-3 h-3 mr-2" /> Output</p>
                       <div className="whitespace-pre-wrap font-sans text-slate-300 leading-relaxed text-sm md:text-lg">{aiResponse}</div>
                     </div>
                   ) : (
                     <div className="h-full flex flex-col items-center justify-center opacity-10">
                        <Cpu className="w-24 h-24 mb-6 text-blue-500 animate-pulse" />
                        <p className="text-xl font-bold uppercase tracking-[0.5em]">Awaiting Query</p>
                     </div>
                   )}
                 </div>
                 <div className="flex gap-4">
                   <input value={aiPrompt} onChange={e => setAiPrompt(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleAiAsk()} placeholder="Ask Hub Brain..." className="flex-1 bg-slate-900 border border-white/10 rounded-xl px-6 py-4 outline-none focus:border-blue-500 text-white shadow-inner" />
                   <button onClick={handleAiAsk} disabled={isAiLoading || !aiPrompt.trim()} className="bg-blue-600 px-8 py-4 rounded-xl font-bold hover:bg-blue-500 shadow-xl transition-all active:scale-95 group">
                    {isAiLoading ? <Loader2 className="animate-spin w-5 h-5" /> : <Send className="w-5 h-5 group-hover:translate-x-1" />}
                   </button>
                 </div>
              </div>
            </div>
          )}

          {activeTab === 'meetings' && (
             <div className="max-w-7xl mx-auto space-y-10 animate-in fade-in duration-500 text-left">
              <div className="flex flex-col md:flex-row md:justify-between gap-10">
                <div className="flex-1">
                  <h2 className="text-3xl md:text-5xl font-bold font-heading mb-3 tracking-tight text-white">Session Agenda</h2>
                  <p className="text-slate-500 text-sm md:text-lg">Real-time Deployment Queue.</p>
                </div>
                {isAdminOrStaff && (
                  <div className="glass p-8 rounded-[2.5rem] w-full max-w-md border border-white/10 shadow-xl">
                    <h3 className="font-bold text-xs mb-6 flex items-center text-blue-400 uppercase tracking-widest"><Plus className="w-4 h-4 mr-2" /> New Task Node</h3>
                    <form onSubmit={handleAddTask} className="flex flex-col space-y-4">
                       <input value={newTaskTitle} onChange={e => setNewTaskTitle(e.target.value)} required placeholder="Title" className="bg-slate-950 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-blue-500 outline-none text-white shadow-inner" />
                       <textarea value={newTaskDesc} onChange={e => setNewTaskDesc(e.target.value)} placeholder="Objective details..." className="bg-slate-950 border border-white/10 rounded-xl px-4 py-3 text-sm h-24 focus:border-blue-500 outline-none resize-none text-white shadow-inner" />
                       <button type="submit" className="bg-blue-600 hover:bg-blue-500 py-3 rounded-xl text-xs font-bold transition-all shadow-xl uppercase tracking-widest">Add Node</button>
                    </form>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                 {sessionTasks.map(task => (
                   <div key={task.id} className={`glass p-8 rounded-[2.5rem] border transition-all ${task.status === 'completed' ? 'border-green-500/20 opacity-50' : 'border-white/5 shadow-xl'}`}>
                      <div className="flex justify-between items-start mb-6">
                         <div className={`p-3 rounded-xl ${task.status === 'completed' ? 'bg-green-500/10 text-green-400' : 'bg-blue-500/10 text-blue-400'}`}><ListTodo className="w-5 h-5" /></div>
                         {isAdminOrStaff && (
                           <div className="flex space-x-2">
                              <button onClick={() => hubService.updateTaskStatus(task.id, task.status === 'completed' ? 'pending' : 'completed')} className="p-2 bg-white/5 rounded-lg hover:text-green-400"><CheckCircle className="w-4 h-4" /></button>
                              <button onClick={() => hubService.deleteTask(task.id)} className="p-2 bg-white/5 rounded-lg hover:text-red-400"><Trash2 className="w-4 h-4" /></button>
                           </div>
                         )}
                      </div>
                      <h4 className="font-bold text-lg mb-2 text-white">{task.title}</h4>
                      <p className="text-xs text-slate-400 mb-6 leading-relaxed line-clamp-3">{task.description}</p>
                      <div className="flex justify-between items-center pt-4 border-t border-white/5">
                         <span className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">{new Date(task.createdAt).toLocaleDateString()}</span>
                         <span className={`text-[10px] px-3 py-1 rounded-lg font-bold uppercase tracking-widest ${task.status === 'completed' ? 'bg-green-500/10 text-green-400' : 'bg-blue-500/10 text-blue-400'}`}>{task.status}</span>
                      </div>
                   </div>
                 ))}
              </div>
            </div>
          )}

          {activeTab === 'admin' && user.role === UserRole.ADMIN && (
            <AdminPanel pendingUsers={pendingUsers} onAction={() => {}} />
          )}
        </main>
      </div>
    </div>
  );
};

export default Dashboard;
