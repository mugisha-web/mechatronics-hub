
import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, Users, Calendar, Settings, Plus, Clock, CheckCircle2, 
  Target, Cpu, Sparkles, Send, Loader2, FileText, ShieldAlert, 
  CheckCircle, Trash2, ListTodo, Hammer, ClipboardList, Menu, X, Rocket,
  AlertCircle, Briefcase, ChevronRight
} from 'lucide-react';
import { UserProfile, UserRole, Project, AttendanceRecord, MeetingNote, UserStatus, SessionTask } from '../types';
import { hubService } from '../services/hubService';
import { GoogleGenAI } from "@google/genai";
import AdminPanel from './AdminPanel';
import { db } from '../services/firebase';

interface DashboardProps {
  user: UserProfile;
}

const Dashboard: React.FC<DashboardProps> = ({ user }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'projects' | 'attendance' | 'meetings' | 'ai-assistant' | 'admin'>('overview');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  const [projects, setProjects] = useState<Project[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [meetingNotes, setMeetingNotes] = useState<MeetingNote[]>([]);
  const [sessionTasks, setSessionTasks] = useState<SessionTask[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [pendingUsers, setPendingUsers] = useState<UserProfile[]>([]);
  
  // Forms & Feedback
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  
  const [isAddingProject, setIsAddingProject] = useState(false);
  const [isProjectLoading, setIsProjectLoading] = useState(false);
  const [projectFeedback, setProjectFeedback] = useState<{ type: 'success' | 'error', msg: string } | null>(null);

  useEffect(() => {
    const unsubProjects = hubService.listenToProjects(setProjects);
    const unsubMeetings = hubService.listenToMeetings(setMeetingNotes);
    const unsubAttendance = hubService.listenToAttendance(setAttendanceRecords);
    const unsubPending = hubService.listenToPendingUsers(setPendingUsers);
    const unsubTasks = hubService.listenToTasks(setSessionTasks);

    let unsubUsers = () => {};
    if (user.role !== UserRole.MEMBER) {
      unsubUsers = db.collection('users').where('status', '==', UserStatus.ACTIVE).onSnapshot(s => {
        setAllUsers(s.docs.map(d => {
          const data = d.data();
          return { ...data, uid: data.uid || d.id } as UserProfile;
        }));
      });
    }

    return () => {
      unsubProjects(); unsubMeetings(); unsubAttendance(); unsubPending(); unsubUsers(); unsubTasks();
    };
  }, [user.role]);

  const handleAiAsk = async () => {
    if (!aiPrompt.trim()) return;
    setIsAiLoading(true);
    setAiResponse('');
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: aiPrompt,
        config: { systemInstruction: "You are an expert mechatronics engineering assistant. Help engineers with hardware, code, and mechanical design. Be technical and concise." }
      });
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
    setIsProjectLoading(true);
    setProjectFeedback(null);
    try {
      const form = e.target as HTMLFormElement;
      const name = (form.elements.namedItem('name') as HTMLInputElement).value;
      const desc = (form.elements.namedItem('desc') as HTMLTextAreaElement).value;
      await hubService.createProject(name, desc);
      setProjectFeedback({ type: 'success', msg: 'Build successfully initialized in database.' });
      setTimeout(() => {
        setIsAddingProject(false);
        setProjectFeedback(null);
      }, 2000);
    } catch (err: any) {
      setProjectFeedback({ type: 'error', msg: err.message || 'Initialization failed.' });
    } finally {
      setIsProjectLoading(false);
    }
  };

  const myAttendance = attendanceRecords.filter(a => a.userId === user.uid);
  const attendanceRate = myAttendance.length > 0 ? (myAttendance.filter(a => a.status === 'present').length / myAttendance.length * 100).toFixed(0) : '0';

  const navItems = [
    { id: 'overview', icon: LayoutDashboard, label: 'Overview' },
    { id: 'projects', icon: Target, label: 'Projects' },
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
              className={`w-full flex items-center space-x-3 px-4 py-3.5 rounded-xl transition-all duration-200 group ${activeTab === item.id ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/30' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
            >
              <item.icon className={`w-5 h-5 transition-transform group-hover:scale-110 ${activeTab === item.id ? 'text-white' : 'text-slate-500 group-hover:text-blue-400'}`} />
              <span className="font-semibold text-sm">{item.label}</span>
            </button>
          ))}
        </nav>
      </div>
      <div className="mt-auto p-6 border-t border-white/5 bg-slate-900/20">
        <div className="flex items-center space-x-3 mb-5">
          <div className="w-10 h-10 rounded-full tech-gradient flex items-center justify-center font-bold text-white shadow-inner border border-white/10">
            {user.fullName.charAt(0)}
          </div>
          <div className="overflow-hidden">
            <p className="text-sm font-bold text-slate-200 truncate">{user.fullName}</p>
            <p className="text-[10px] text-blue-400 font-bold uppercase tracking-widest">{user.role}</p>
          </div>
        </div>
        <button onClick={() => hubService.logout().then(() => window.location.reload())} className="w-full flex items-center justify-center space-x-2 py-2.5 text-xs font-bold text-red-400 hover:text-white hover:bg-red-500/10 border border-red-500/20 rounded-xl transition-all uppercase tracking-widest">
          <span>Exit System</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-950">
      {/* Mobile Drawer Backdrop */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/80 backdrop-blur-md z-40 lg:hidden transition-opacity duration-300"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar - Desktop & Mobile Drawer */}
      <aside className={`fixed lg:static inset-y-0 left-0 w-72 glass border-r border-white/5 z-50 transform transition-transform duration-300 ease-in-out lg:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <SidebarContent />
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-slate-950">
        {/* Mobile Navbar */}
        <header className="lg:hidden flex items-center justify-between p-4 glass border-b border-white/5 z-30">
          <div className="flex items-center space-x-3 text-blue-500 font-bold font-heading">
            <Cpu className="w-6 h-6" />
            <span className="tracking-tight">M-HUB</span>
          </div>
          <button onClick={() => setIsSidebarOpen(true)} className="p-2 text-slate-300 bg-white/5 rounded-lg border border-white/10 active:scale-95 transition-all">
            <Menu className="w-6 h-6" />
          </button>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-8 lg:p-10 custom-scrollbar">
          {activeTab === 'overview' && (
            <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 text-left">
              <header className="flex flex-col md:flex-row md:justify-between md:items-end gap-6">
                <div>
                  <h2 className="text-3xl md:text-5xl font-bold font-heading mb-3 tracking-tight">Main Terminal</h2>
                  <p className="text-slate-500 text-sm md:text-lg">Synchronizing with node <span className="text-blue-500 font-mono">192.168.1.HUB</span> • Authenticated as <span className="text-slate-300 font-bold">{user.fullName}</span></p>
                </div>
                {isAdminOrStaff && (
                  <button 
                    onClick={() => { setActiveTab('projects'); setIsAddingProject(true); }} 
                    className="w-full md:w-auto bg-blue-600 hover:bg-blue-500 px-8 py-4 rounded-2xl font-bold text-sm flex items-center justify-center space-x-3 shadow-xl shadow-blue-900/40 transition-all transform hover:-translate-y-1 active:scale-95 group"
                  >
                    <Rocket className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                    <span>Initialize Build</span>
                  </button>
                )}
              </header>

              {/* Stats Grid - Live calculation */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
                {[
                  { label: 'Project Nodes', value: projects.length, icon: Target, color: 'text-blue-400', bg: 'bg-blue-500/10' },
                  { label: 'Attendance Log', value: `${attendanceRate}%`, icon: Clock, color: 'text-green-400', bg: 'bg-green-500/10' },
                  { label: 'System Tasks', value: sessionTasks.filter(t => t.status === 'pending').length, icon: ListTodo, color: 'text-purple-400', bg: 'bg-purple-500/10' },
                  { label: 'Active Members', value: allUsers.length || 'Sync...', icon: Users, color: 'text-orange-400', bg: 'bg-orange-500/10' }
                ].map((stat, i) => (
                  <div key={i} className="glass p-6 rounded-3xl border border-white/5 hover:bg-white/10 transition-all group relative overflow-hidden">
                    <div className={`p-3 w-fit rounded-2xl ${stat.bg} ${stat.color} mb-5 group-hover:scale-110 transition-transform`}><stat.icon className="w-6 h-6" /></div>
                    <p className="text-3xl md:text-4xl font-bold mb-1 tracking-tighter text-slate-100">{stat.value}</p>
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.2em]">{stat.label}</p>
                  </div>
                ))}
              </div>

              {/* Overview Layout */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
                <div className="lg:col-span-2 space-y-6">
                  {/* Latest Project Hero */}
                  <div className="glass p-6 md:p-10 rounded-[2.5rem] relative overflow-hidden group min-h-[250px] flex flex-col justify-center border border-white/10">
                    {projects.length > 0 ? (
                      <div className="relative z-10">
                        <div className="flex items-center space-x-2 text-blue-400 text-[10px] font-bold uppercase tracking-[0.3em] mb-4">
                          <Target className="w-3 h-3" />
                          <span>Primary Objective</span>
                        </div>
                        <h3 className="text-2xl md:text-4xl font-bold mb-4 tracking-tight text-white">{projects[0].name}</h3>
                        <p className="text-slate-400 mb-8 text-sm md:text-lg max-w-xl leading-relaxed line-clamp-2">{projects[0].description}</p>
                        <div className="space-y-4 max-w-sm">
                          <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-slate-500">
                            <span>Development Stage</span>
                            <span className="text-blue-400">{projects[0].level}/5</span>
                          </div>
                          <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden border border-white/5">
                            <div 
                              className="h-full bg-blue-500 tech-gradient transition-all duration-1000 shadow-[0_0_20px_rgba(59,130,246,0.6)]" 
                              style={{ width: `${(projects[0].level) * 20}%` }} 
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="relative z-10 flex flex-col items-center justify-center opacity-30 py-12">
                        <Cpu className="w-16 h-16 mb-4 text-slate-400" />
                        <p className="font-bold uppercase text-xs tracking-[0.4em] text-center">No project nodes active in cluster</p>
                      </div>
                    )}
                    <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
                       <Target className="w-64 h-64 -mr-20 -mt-20 group-hover:scale-110 group-hover:rotate-6 transition-transform duration-1000" />
                    </div>
                  </div>

                  {/* Tasks Quick Peek */}
                  <div className="glass p-6 md:p-8 rounded-[2.5rem] border border-white/10">
                     <h3 className="font-bold mb-8 flex items-center text-lg md:text-xl text-slate-100 tracking-tight">
                        <ListTodo className="w-6 h-6 mr-3 text-blue-400" /> 
                        Priority Queue
                     </h3>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {sessionTasks.filter(t => t.status === 'pending').length === 0 ? (
                          <div className="md:col-span-2 py-10 text-center bg-white/5 rounded-3xl border border-dashed border-white/10 flex flex-col items-center">
                            <CheckCircle2 className="w-10 h-10 mb-3 text-green-500 opacity-20" />
                            <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">All tasks completed or cleared</p>
                          </div>
                        ) : (
                          sessionTasks.filter(t => t.status === 'pending').slice(0, 4).map(t => (
                            <div key={t.id} className="p-5 bg-white/5 rounded-2xl border border-white/5 hover:border-blue-500/30 transition-all flex items-start space-x-4">
                               <div className="p-2 bg-blue-500/10 rounded-lg text-blue-400"><Briefcase className="w-4 h-4" /></div>
                               <div className="overflow-hidden">
                                 <p className="font-bold text-slate-200 text-sm truncate mb-0.5">{t.title}</p>
                                 <p className="text-[10px] text-slate-500 line-clamp-1">{t.description}</p>
                               </div>
                            </div>
                          ))
                        )}
                     </div>
                  </div>
                </div>

                {/* Info Sidebar */}
                <div className="space-y-6">
                  <div className="bg-gradient-to-br from-blue-600 to-indigo-800 p-8 rounded-[2.5rem] shadow-2xl border border-white/10 relative overflow-hidden flex flex-col">
                     <div className="relative z-10">
                       <h3 className="font-bold text-white text-xl mb-3 tracking-tight">System Notification</h3>
                       <p className="text-blue-100 text-sm mb-8 opacity-80 leading-relaxed font-medium">
                         MECHATRONICS HUB ubu iri mu buryo bwa "Real-time Synchronization". Amakuru yose winjiza ahita agaragara kuri bose ako kanya.
                       </p>
                       <button onClick={() => setActiveTab('meetings')} className="w-full py-4 bg-white text-blue-800 rounded-2xl font-bold text-xs uppercase tracking-widest hover:bg-blue-50 transition-all transform active:scale-95 shadow-xl flex items-center justify-center group">
                         <span>Go to Agenda</span>
                         <ChevronRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                       </button>
                     </div>
                     <Settings className="absolute -bottom-6 -right-6 w-40 h-40 text-white/5 animate-gear pointer-events-none" />
                  </div>

                  <div className="glass p-8 rounded-[2.5rem] border border-white/5">
                    <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.3em] mb-6">Operative Status</h4>
                    <div className="flex items-center justify-between mb-4 pb-4 border-b border-white/5">
                      <span className="text-sm text-slate-400 font-medium">Auth Rank</span>
                      <span className="text-sm font-bold text-blue-400 uppercase tracking-widest">{user.role}</span>
                    </div>
                    <div className="flex items-center justify-between mb-4 pb-4 border-b border-white/5">
                      <span className="text-sm text-slate-400 font-medium">Session State</span>
                      <span className="text-sm font-bold text-green-400 uppercase tracking-widest">ACTIVE</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-400 font-medium">DB Connection</span>
                      <span className="text-sm font-bold text-blue-400 uppercase tracking-widest">CONNECTED</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'projects' && (
            <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500 text-left">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                  <h2 className="text-3xl md:text-5xl font-bold font-heading mb-3 tracking-tight">Build Nodes</h2>
                  <p className="text-slate-500 text-sm md:text-lg">Track mechanical and electronic project life-cycles.</p>
                </div>
                {isAdminOrStaff && !isAddingProject && (
                  <button onClick={() => setIsAddingProject(true)} className="w-full md:w-auto bg-blue-600 hover:bg-blue-500 px-8 py-4 rounded-2xl font-bold flex items-center justify-center space-x-3 transition-all transform active:scale-95 shadow-xl shadow-blue-900/30">
                    <Plus className="w-5 h-5" />
                    <span>Start New Node</span>
                  </button>
                )}
              </div>

              {isAddingProject && (
                <div className="glass p-6 md:p-10 rounded-[3rem] border-2 border-blue-500/30 animate-in zoom-in duration-300 relative shadow-2xl">
                  <button onClick={() => setIsAddingProject(false)} className="absolute top-6 right-6 p-2 text-slate-500 hover:text-white transition-colors">
                    <X className="w-6 h-6" />
                  </button>
                  <form onSubmit={handleCreateProject} className="space-y-8">
                     <div className="flex items-center space-x-4 mb-2">
                        <div className="p-3 bg-blue-600/10 rounded-2xl text-blue-400"><Rocket className="w-6 h-6" /></div>
                        <h3 className="text-2xl font-bold tracking-tight text-white uppercase tracking-widest">Initialize Node</h3>
                     </div>

                     {projectFeedback && (
                       <div className={`p-5 rounded-2xl text-sm font-bold flex items-center space-x-4 animate-in slide-in-from-top-2 ${projectFeedback.type === 'success' ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
                          {projectFeedback.type === 'success' ? <CheckCircle className="w-6 h-6" /> : <AlertCircle className="w-6 h-6" />}
                          <span>{projectFeedback.msg}</span>
                       </div>
                     )}

                     <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-3">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.3em] ml-2">Project Designation</label>
                          <input name="name" required placeholder="e.g. Hexapod MK-IV" className="w-full bg-slate-900 border border-white/10 rounded-2xl px-6 py-5 focus:border-blue-500 focus:bg-slate-900 outline-none transition-all text-white placeholder:text-slate-700 text-lg shadow-inner" />
                        </div>
                        <div className="flex items-end">
                           <button 
                            type="submit" 
                            disabled={isProjectLoading}
                            className="w-full bg-blue-600 py-5 rounded-2xl font-bold hover:bg-blue-500 transition-all shadow-xl flex items-center justify-center space-x-3 disabled:bg-slate-800 disabled:opacity-50 text-lg uppercase tracking-widest"
                           >
                            {isProjectLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Send className="w-6 h-6" />}
                            <span>Authorize Deployment</span>
                           </button>
                        </div>
                     </div>
                     <div className="space-y-3">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.3em] ml-2">Engineering Scope</label>
                        <textarea name="desc" required placeholder="Describe technical requirements, hardware list, and milestones..." className="w-full bg-slate-900 border border-white/10 rounded-2xl px-6 py-5 h-40 focus:border-blue-500 focus:bg-slate-900 outline-none resize-none transition-all text-white placeholder:text-slate-700 leading-relaxed text-lg shadow-inner" />
                     </div>
                  </form>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-10">
                 {projects.length > 0 ? projects.map(proj => (
                   <div key={proj.id} className="glass p-8 md:p-10 rounded-[3rem] relative overflow-hidden group hover:border-blue-500/30 transition-all border border-white/5">
                      <div className="relative z-10 h-full flex flex-col">
                         <div className="flex justify-between items-start mb-8">
                            <div className="flex flex-col space-y-2">
                              <h3 className="text-2xl md:text-3xl font-bold tracking-tight text-white">{proj.name}</h3>
                              <div className="flex">
                                <span className="text-[10px] bg-blue-500/10 text-blue-400 px-3 py-1.5 rounded-xl font-bold uppercase tracking-[0.2em] border border-blue-500/20">{proj.status}</span>
                              </div>
                            </div>
                            {isAdminOrStaff && (
                              <button onClick={() => hubService.updateProject(proj.id, { level: Math.min(5, proj.level + 1) })} title="Increment Build Level" className="p-4 bg-white/5 rounded-2xl hover:bg-blue-600 text-slate-400 hover:text-white transition-all transform active:scale-90 border border-white/10">
                                <Hammer className="w-6 h-6" />
                              </button>
                            )}
                         </div>
                         <p className="text-slate-400 text-sm md:text-lg mb-10 leading-relaxed line-clamp-4">{proj.description}</p>
                         <div className="space-y-5 pt-8 border-t border-white/5 mt-auto">
                            <div className="flex justify-between text-[10px] font-bold uppercase tracking-[0.3em] text-slate-500">
                               <span>Development Progress</span>
                               <span className="text-blue-400">{proj.level} / 5</span>
                            </div>
                            <div className="flex gap-2 h-3">
                               {[1,2,3,4,5].map(step => (
                                 <div key={step} className={`flex-1 rounded-full transition-all duration-1000 ${proj.level >= step ? 'bg-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.6)]' : 'bg-slate-900 border border-white/5'}`} />
                               ))}
                            </div>
                         </div>
                      </div>
                      <div className="absolute -bottom-16 -right-16 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity duration-1000">
                        <Cpu className="w-64 h-64 -rotate-12 group-hover:rotate-0 transition-transform duration-[2s]" />
                      </div>
                   </div>
                 )) : (
                   <div className="md:col-span-2 py-32 text-center glass rounded-[3rem] border-2 border-dashed border-white/10">
                      <Cpu className="w-20 h-20 mx-auto mb-6 text-slate-700 animate-pulse" />
                      <p className="text-xl font-bold text-slate-600 uppercase tracking-[0.5em]">No active nodes detected</p>
                      <p className="text-sm text-slate-700 mt-4">Database is synchronized and empty.</p>
                   </div>
                 )}
              </div>
            </div>
          )}

          {activeTab === 'attendance' && (
            <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500 text-left">
              <header>
                <h2 className="text-3xl md:text-5xl font-bold font-heading mb-3 tracking-tight">Access Logs</h2>
                <p className="text-slate-500 text-sm md:text-lg">Member synchronization protocol registry.</p>
              </header>
              
              {isAdminOrStaff ? (
                <div className="glass rounded-[2.5rem] overflow-hidden border border-white/10 shadow-2xl">
                  <div className="overflow-x-auto custom-scrollbar">
                    <table className="w-full min-w-[700px]">
                      <thead>
                        <tr className="bg-white/5">
                          <th className="px-10 py-6 text-left text-[10px] font-bold uppercase tracking-[0.3em] text-slate-500">Operative Identity</th>
                          <th className="px-10 py-6 text-center text-[10px] font-bold uppercase tracking-[0.3em] text-slate-500">Authorization Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {allUsers.length > 0 ? allUsers.map(member => (
                          <tr key={member.uid} className="hover:bg-white/5 transition-colors group">
                            <td className="px-10 py-7">
                              <div className="flex items-center space-x-4">
                                <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400 font-bold border border-blue-500/20">{member.fullName.charAt(0)}</div>
                                <div>
                                  <p className="font-bold text-lg text-slate-100 group-hover:text-blue-400 transition-colors">{member.fullName}</p>
                                  <p className="text-xs text-slate-500 font-medium tracking-wide">{member.email}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-10 py-7">
                               <div className="flex justify-center space-x-3">
                                 <button onClick={() => hubService.recordAttendance(member.uid, member.fullName, 'present')} className="px-6 py-2.5 bg-green-500/10 text-green-400 border border-green-500/20 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-green-600 hover:text-white transition-all transform active:scale-95">Mark Present</button>
                                 <button onClick={() => hubService.recordAttendance(member.uid, member.fullName, 'absent')} className="px-6 py-2.5 bg-red-500/10 text-red-400 border border-red-500/20 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-red-600 hover:text-white transition-all transform active:scale-95">Mark Absent</button>
                               </div>
                            </td>
                          </tr>
                        )) : (
                          <tr>
                            <td colSpan={2} className="p-32 text-center text-slate-700 font-bold uppercase tracking-[0.4em] animate-pulse">Synchronizing Cluster Nodes...</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="glass p-8 md:p-12 rounded-[3rem] max-w-2xl mx-auto border border-white/10 shadow-2xl">
                  <h3 className="text-2xl font-bold mb-10 flex items-center text-slate-100 tracking-tight">
                    <Clock className="w-6 h-6 mr-3 text-blue-400" />
                    Personal Activity Log
                  </h3>
                  <div className="space-y-4">
                    {myAttendance.length > 0 ? myAttendance.map(rec => (
                      <div key={rec.id} className="flex justify-between items-center p-6 bg-white/5 rounded-[1.5rem] border border-white/5 hover:border-white/10 transition-all">
                        <span className="font-bold text-slate-300">{rec.date}</span>
                        <div className="flex items-center space-x-3">
                          <span className={`text-[10px] font-bold uppercase tracking-widest px-4 py-2 rounded-xl border ${rec.status === 'present' ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'}`}>
                            {rec.status}
                          </span>
                        </div>
                      </div>
                    )) : (
                      <div className="py-20 text-center opacity-30 flex flex-col items-center">
                        <ClipboardList className="w-16 h-16 mb-4" />
                        <p className="text-sm font-bold uppercase tracking-[0.3em]">Registry Empty</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'ai-assistant' && (
            <div className="h-full max-w-5xl mx-auto flex flex-col space-y-8 animate-in fade-in duration-500 text-left">
              <header>
                <h2 className="text-3xl md:text-5xl font-bold font-heading mb-3 tracking-tight">Hub Brain (AI)</h2>
                <p className="text-slate-500 text-sm md:text-lg">Mechatronics intelligence node powered by Gemini 3.0 Pro.</p>
              </header>
              <div className="flex-1 glass rounded-[3rem] p-4 md:p-10 flex flex-col overflow-hidden shadow-2xl border-2 border-blue-500/10 relative">
                 <div className="flex-1 overflow-y-auto mb-8 pr-4 custom-scrollbar space-y-6">
                   {aiResponse ? (
                     <div className="bg-blue-500/5 p-8 md:p-12 rounded-[2.5rem] border border-blue-500/10 relative animate-in slide-in-from-bottom-6">
                       <div className="flex items-center space-x-3 mb-8">
                         <div className="w-10 h-10 rounded-2xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-900/40">
                            <Sparkles className="w-6 h-6 text-white" />
                         </div>
                         <p className="text-blue-400 text-[10px] font-bold uppercase tracking-[0.4em]">Neural Output</p>
                       </div>
                       <div className="whitespace-pre-wrap font-sans text-slate-300 leading-relaxed text-sm md:text-xl selection:bg-blue-500/40 first-letter:text-4xl first-letter:font-bold first-letter:text-blue-500">
                         {aiResponse}
                       </div>
                     </div>
                   ) : (
                     <div className="h-full flex flex-col items-center justify-center opacity-10 py-32">
                        <Cpu className="w-32 h-32 mb-8 animate-pulse text-blue-500" />
                        <p className="text-2xl md:text-3xl font-bold uppercase tracking-[0.6em] text-center">Awaiting Data Query...</p>
                     </div>
                   )}
                 </div>
                 <div className="flex flex-col sm:flex-row gap-4">
                   <input 
                    type="text" 
                    value={aiPrompt} 
                    onChange={e => setAiPrompt(e.target.value)} 
                    onKeyDown={e => e.key === 'Enter' && handleAiAsk()}
                    placeholder="Ask about PID tuning, CAD, or Arduino optimization..." 
                    className="flex-1 bg-slate-900/60 border border-white/10 rounded-2xl px-8 py-5 outline-none focus:border-blue-500 focus:bg-slate-900 transition-all text-sm md:text-lg text-white placeholder:text-slate-700 shadow-inner" 
                   />
                   <button 
                    onClick={handleAiAsk} 
                    disabled={isAiLoading || !aiPrompt.trim()} 
                    className="bg-blue-600 px-10 py-5 rounded-2xl font-bold hover:bg-blue-500 disabled:bg-slate-800 disabled:opacity-50 flex items-center justify-center space-x-4 transition-all text-white shadow-2xl shadow-blue-900/50 transform active:scale-95 group"
                   >
                    {isAiLoading ? <Loader2 className="animate-spin w-6 h-6" /> : <Send className="w-6 h-6 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />}
                    <span className="text-lg uppercase tracking-widest">Transmit</span>
                   </button>
                 </div>
              </div>
            </div>
          )}

          {activeTab === 'meetings' && (
            <div className="max-w-7xl mx-auto space-y-10 animate-in fade-in duration-500 text-left">
              <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-10">
                <div>
                  <h2 className="text-3xl md:text-5xl font-bold font-heading mb-4 tracking-tight text-white">Session Agenda</h2>
                  <p className="text-slate-500 text-sm md:text-lg">Deployment queue for the current engineering block.</p>
                </div>
                {isAdminOrStaff && (
                  <div className="glass p-8 md:p-10 rounded-[2.5rem] w-full max-w-md border-2 border-blue-500/20 shadow-2xl animate-in slide-in-from-right-8 bg-slate-900/40">
                    <h3 className="font-bold text-xs mb-6 flex items-center text-blue-400 uppercase tracking-[0.4em]"><Plus className="w-5 h-5 mr-3" /> Queue Node</h3>
                    <form onSubmit={handleAddTask} className="flex flex-col space-y-4">
                       <input value={newTaskTitle} onChange={e => setNewTaskTitle(e.target.value)} required placeholder="Node Title" className="bg-slate-950/80 border border-white/10 rounded-2xl px-5 py-4 text-sm focus:border-blue-500 outline-none transition-all text-white shadow-inner" />
                       <textarea value={newTaskDesc} onChange={e => setNewTaskDesc(e.target.value)} placeholder="Description..." className="bg-slate-950/80 border border-white/10 rounded-2xl px-5 py-4 text-sm h-32 focus:border-blue-500 outline-none resize-none transition-all text-white shadow-inner" />
                       <button type="submit" className="bg-blue-600 hover:bg-blue-500 py-4 rounded-2xl text-sm font-bold flex items-center justify-center space-x-3 transition-all transform active:scale-95 shadow-xl shadow-blue-900/30 uppercase tracking-widest"><Send className="w-5 h-5" /><span>Add to Queue</span></button>
                    </form>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
                 {sessionTasks.length > 0 ? sessionTasks.map(task => (
                   <div key={task.id} className={`glass p-8 rounded-[2.5rem] border-2 transition-all hover:bg-white/5 ${task.status === 'completed' ? 'border-green-500/20 opacity-50 grayscale-[0.5]' : 'border-white/5 shadow-xl'}`}>
                      <div className="flex justify-between items-start mb-6">
                         <div className={`p-4 rounded-2xl ${task.status === 'completed' ? 'bg-green-500/10 text-green-400' : 'bg-blue-500/10 text-blue-400'}`}>
                            <ListTodo className="w-6 h-6" />
                         </div>
                         {isAdminOrStaff && (
                           <div className="flex space-x-2">
                              <button onClick={() => hubService.updateTaskStatus(task.id, task.status === 'completed' ? 'pending' : 'completed')} className={`p-3 rounded-xl transition-all ${task.status === 'completed' ? 'bg-green-600 text-white shadow-lg' : 'bg-white/5 text-slate-500 hover:text-green-400 hover:bg-green-500/10'}`}><CheckCircle className="w-5 h-5" /></button>
                              <button onClick={() => hubService.deleteTask(task.id)} className="p-3 bg-white/5 rounded-xl text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-all"><Trash2 className="w-5 h-5" /></button>
                           </div>
                         )}
                      </div>
                      <h4 className="font-bold text-xl mb-3 tracking-tight text-slate-100">{task.title}</h4>
                      <p className="text-sm md:text-base text-slate-400 mb-8 leading-relaxed line-clamp-4">{task.description}</p>
                      <div className="flex justify-between items-center mt-auto pt-6 border-t border-white/5">
                         <div className="flex items-center space-x-2 text-slate-600">
                            <Clock className="w-4 h-4" />
                            <span className="text-[10px] font-bold uppercase tracking-widest">{new Date(task.createdAt).toLocaleDateString()}</span>
                         </div>
                         <span className={`text-[10px] px-4 py-2 rounded-xl font-bold uppercase tracking-widest ${task.status === 'completed' ? 'bg-green-500/20 text-green-400 border border-green-500/20' : 'bg-blue-500/20 text-blue-400 border border-blue-500/20'}`}>{task.status}</span>
                      </div>
                   </div>
                 )) : (
                   <div className="md:col-span-2 lg:col-span-3 py-32 text-center glass rounded-[3rem] border-2 border-dashed border-white/10 opacity-30">
                      <ListTodo className="w-16 h-16 mx-auto mb-6 text-slate-700" />
                      <p className="text-lg font-bold uppercase tracking-[0.4em] text-slate-600">Agenda Queue Empty</p>
                      <p className="text-sm mt-4">Database node is ready for data entry.</p>
                   </div>
                 )}
              </div>
            </div>
          )}

          {activeTab === 'admin' && user.role === UserRole.ADMIN && (
            <div className="max-w-7xl mx-auto animate-in fade-in duration-500">
              <AdminPanel pendingUsers={pendingUsers} onAction={() => {}} />
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default Dashboard;
