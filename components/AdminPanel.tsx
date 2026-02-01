
import React, { useState, useEffect } from 'react';
// Fix: Added Plus to the imported icons
import { Check, X, UserCheck, AlertCircle, ShieldAlert, Cog, UserPlus, Mail, User, Shield, Briefcase, Loader2, CheckCircle2, ChevronRight, Search, Users, Boxes, Trash2, ShieldCheck, ShieldX, Edit3, Target, Plus } from 'lucide-react';
import { UserProfile, UserRole, UserStatus, Team, Project } from '../types';
import { hubService, SYSTEM_ADMIN_UID } from '../services/hubService';

interface AdminPanelProps {
  pendingUsers: UserProfile[];
  onAction: () => void;
}

const AdminPanel: React.FC<AdminPanelProps> = ({ pendingUsers, onAction }) => {
  const [loading, setLoading] = useState<string | null>(null);
  const [showAddTeam, setShowAddTeam] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [allTeams, setAllTeams] = useState<Team[]>([]);
  const [allProjects, setAllProjects] = useState<Project[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  useEffect(() => {
    const unsubUsers = hubService.listenToAllUsers(setAllUsers);
    const unsubTeams = hubService.listenToTeams(setAllTeams);
    const unsubProjects = hubService.listenToProjects(setAllProjects);
    
    return () => { unsubUsers(); unsubTeams(); unsubProjects(); };
  }, []);

  const handleUpdateRole = async (uid: string, role: UserRole) => {
    setLoading(`role-${uid}`);
    try {
      await hubService.updateUserRole(uid, role);
      setSuccess("Role updated.");
      setTimeout(() => setSuccess(null), 2000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(null);
    }
  };

  const handleToggleApproval = async (uid: string, current: boolean) => {
    setLoading(`approve-${uid}`);
    try {
      const user = allUsers.find(u => u.uid === uid);
      if (!user) return;
      await hubService.updateUserStatusAndApproval(uid, user.status, !current);
      setSuccess(`User ${!current ? 'Approved' : 'Unapproved'}`);
      setTimeout(() => setSuccess(null), 2000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(null);
    }
  };

  const handleUpdateStatus = async (uid: string, status: UserStatus) => {
    setLoading(`status-${uid}`);
    try {
      const user = allUsers.find(u => u.uid === uid);
      if (!user) return;
      await hubService.updateUserStatusAndApproval(uid, status, user.approved);
      setSuccess(`Status updated to ${status}`);
      setTimeout(() => setSuccess(null), 2000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(null);
    }
  };

  const handleTeamAction = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading('team-action');
    try {
      const form = e.target as HTMLFormElement;
      const name = (form.elements.namedItem('teamName') as HTMLInputElement).value;
      const projId = (form.elements.namedItem('projectId') as HTMLSelectElement).value;
      const task = (form.elements.namedItem('activeTask') as HTMLInputElement).value;
      const selectedMembers = Array.from(form.querySelectorAll('input[name="members"]:checked')).map((el: any) => el.value);
      
      if (selectedMembers.length === 0) throw new Error("Select at least one member.");

      if (editingTeam) {
        // Fix: Added updateTeam to hubService so this call now works
        await hubService.updateTeam(editingTeam.id, { name, projectId: projId, activeTask: task, members: selectedMembers });
        setSuccess(`Squad ${name} updated.`);
      } else {
        await hubService.createTeam(name, projId, task, selectedMembers);
        setSuccess(`Squad ${name} activated.`);
      }
      
      form.reset();
      setShowAddTeam(false);
      setEditingTeam(null);
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(null);
    }
  };

  const handleDeleteTeam = async (id: string) => {
    if (!confirm("Deactivate this squad node? This will dissolve the team.")) return;
    try {
      await hubService.deleteTeam(id);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const getMemberName = (uid: string) => allUsers.find(u => u.uid === uid)?.fullName || "Unknown";
  const getProjectName = (pid: string) => allProjects.find(p => p.id === pid)?.name || "Incomplete Build";

  const filteredUsers = allUsers.filter(u => 
    u.fullName.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.email.toLowerCase().includes(searchTerm.toLowerCase())
  ).sort((a, b) => (a.status === UserStatus.PENDING ? -1 : 1));

  return (
    <div className="p-4 md:p-8 animate-in fade-in duration-500 text-left">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
        <div className="flex items-center space-x-4">
          <div className="p-3 bg-red-500/10 rounded-2xl border border-red-500/20 shadow-lg shadow-red-500/5">
            <ShieldAlert className="w-8 h-8 text-red-500" />
          </div>
          <div>
            <h2 className="text-3xl font-bold font-heading tracking-tight text-white">Admin Terminal</h2>
            <p className="text-slate-500 text-sm font-medium uppercase tracking-widest">Global Control & Operative Clearance</p>
          </div>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={() => { setShowAddTeam(!showAddTeam); setEditingTeam(null); }}
            className="flex items-center justify-center space-x-2 px-6 py-3.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl font-bold shadow-xl active:scale-95 transition-all group"
          >
            <Boxes className="w-5 h-5 group-hover:rotate-12 transition-transform" />
            <span className="uppercase tracking-widest text-[10px]">{showAddTeam ? 'Close Panel' : 'New Squad'}</span>
          </button>
        </div>
      </div>

      {(error || success) && (
        <div className={`mb-8 p-5 rounded-2xl flex items-center space-x-4 animate-in slide-in-from-top-2 border ${error ? 'bg-red-500/10 border-red-500/20 text-red-400' : 'bg-green-500/10 border-green-500/20 text-green-400'}`}>
          {error ? <AlertCircle className="w-6 h-6" /> : <CheckCircle2 className="w-6 h-6" />}
          <p className="font-bold text-xs uppercase tracking-widest">{error || success}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        
        {/* Squad Tactical Control Center */}
        <div className="lg:col-span-12 space-y-8">
           <section className="space-y-6">
              <div className="flex items-center justify-between px-2">
                 <div className="flex items-center space-x-3">
                    <Boxes className="w-6 h-6 text-purple-400" />
                    <h3 className="text-xl font-bold tracking-tight text-white">Squad Tactical Control</h3>
                 </div>
                 <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest bg-slate-900 px-3 py-1.5 rounded-full border border-white/5">
                    Active Nodes: {allTeams.length}
                 </div>
              </div>

              {showAddTeam || editingTeam ? (
                <div className="glass p-8 rounded-[2.5rem] border-2 border-purple-500/30 animate-in zoom-in-95 duration-300 shadow-2xl relative overflow-hidden">
                   <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none">
                      <Boxes className="w-64 h-64 text-purple-500" />
                   </div>
                   <h3 className="text-xl font-bold mb-8 flex items-center text-purple-400 uppercase tracking-widest relative z-10">
                    {/* Fix: Plus icon is now correctly available */}
                    {editingTeam ? <Edit3 className="w-6 h-6 mr-3" /> : <Plus className="w-6 h-6 mr-3" />}
                    {editingTeam ? `Reconfiguring ${editingTeam.name}` : 'Initialize New Squad Node'}
                  </h3>
                  <form onSubmit={handleTeamAction} className="space-y-6 relative z-10">
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-2">
                           <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-2">Squad Identity</label>
                           <input name="teamName" defaultValue={editingTeam?.name} required placeholder="e.g. Robotics Unit A" className="w-full bg-slate-950 border border-white/10 rounded-2xl py-4 px-5 focus:border-purple-500 outline-none text-white shadow-inner" />
                        </div>
                        <div className="space-y-2">
                           <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-2">Assign Project</label>
                           <select name="projectId" defaultValue={editingTeam?.projectId} required className="w-full bg-slate-950 border border-white/10 rounded-2xl py-4 px-5 focus:border-purple-500 outline-none text-white shadow-inner cursor-pointer">
                              {allProjects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                           </select>
                        </div>
                     </div>
                     <div className="space-y-2">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-2">Current Mission Directive</label>
                        <input name="activeTask" defaultValue={editingTeam?.activeTask} required placeholder="e.g. LIDAR Calibration protocol" className="w-full bg-slate-950 border border-white/10 rounded-2xl py-4 px-5 focus:border-purple-500 outline-none text-white shadow-inner" />
                     </div>
                     <div className="space-y-2">
                        <div className="flex items-center justify-between mb-2">
                           <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-2">Operative Selection</label>
                           <span className="text-[8px] text-slate-600 font-bold uppercase">Only Active Operatives Shown</span>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 max-h-56 overflow-y-auto custom-scrollbar p-5 bg-slate-950/50 rounded-2xl border border-white/5">
                           {allUsers.filter(u => u.status === UserStatus.ACTIVE).map(u => (
                             <label key={u.uid} className={`flex items-center space-x-3 p-3 hover:bg-white/5 rounded-xl cursor-pointer transition-all border border-transparent hover:border-white/5 group`}>
                               <input type="checkbox" name="members" value={u.uid} defaultChecked={editingTeam?.members.includes(u.uid)} className="w-4 h-4 accent-purple-500 rounded border-white/10 bg-slate-900" />
                               <span className="text-xs font-bold text-slate-400 group-hover:text-white truncate">{u.fullName}</span>
                             </label>
                           ))}
                        </div>
                     </div>
                     <div className="flex gap-4 pt-4">
                        <button type="submit" disabled={loading === 'team-action'} className="flex-1 bg-purple-600 py-4 rounded-2xl font-bold flex items-center justify-center space-x-3 hover:bg-purple-500 transition-all shadow-xl shadow-purple-900/20 active:scale-95">
                           {loading === 'team-action' ? <Loader2 className="animate-spin w-5 h-5" /> : <Check className="w-5 h-5" />}
                           <span className="uppercase tracking-widest text-xs">{editingTeam ? 'Save Configuration' : 'Deploy Squad'}</span>
                        </button>
                        {editingTeam && (
                           <button type="button" onClick={() => { setEditingTeam(null); setShowAddTeam(false); }} className="px-8 py-4 bg-slate-800 hover:bg-slate-700 text-white rounded-2xl font-bold transition-all uppercase tracking-widest text-xs">Cancel</button>
                        )}
                     </div>
                  </form>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                   {allTeams.length === 0 ? (
                      <div className="col-span-full py-20 glass rounded-[2.5rem] flex flex-col items-center justify-center opacity-30 border-dashed border-2 border-white/10">
                         <Boxes className="w-16 h-16 mb-4" />
                         <p className="font-bold uppercase tracking-[0.4em] text-xs">No Squad Nodes Established</p>
                      </div>
                   ) : allTeams.map(team => (
                      <div key={team.id} className="glass p-6 rounded-[2rem] border border-white/5 hover:border-purple-500/30 transition-all group flex flex-col relative overflow-hidden">
                         <div className="flex justify-between items-start mb-6">
                            <div className="p-3 bg-purple-500/10 rounded-xl border border-purple-500/20 group-hover:scale-110 transition-transform"><Boxes className="w-5 h-5 text-purple-400" /></div>
                            <div className="flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                               <button onClick={() => setEditingTeam(team)} className="p-2.5 bg-white/5 hover:bg-blue-600 rounded-lg transition-colors"><Edit3 className="w-4 h-4" /></button>
                               <button onClick={() => handleDeleteTeam(team.id)} className="p-2.5 bg-white/5 hover:bg-red-600 rounded-lg transition-colors"><Trash2 className="w-4 h-4" /></button>
                            </div>
                         </div>
                         <h4 className="font-bold text-lg mb-1 text-white">{team.name}</h4>
                         <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center mb-6">
                            <Target className="w-3 h-3 mr-1.5 text-blue-400" /> {getProjectName(team.projectId)}
                         </p>

                         <div className="bg-slate-900/50 p-4 rounded-xl border border-white/5 mb-6 flex-1">
                            <p className="text-[9px] font-bold text-purple-400 uppercase tracking-widest mb-1.5">Active Objective</p>
                            <p className="text-xs text-slate-300 leading-relaxed italic">"{team.activeTask}"</p>
                         </div>

                         <div className="space-y-3">
                            <p className="text-[9px] font-bold text-slate-600 uppercase tracking-widest">Teammates Deployed ({team.members.length})</p>
                            <div className="flex flex-wrap gap-2">
                               {team.members.slice(0, 4).map(uid => (
                                 <div key={uid} title={getMemberName(uid)} className="w-7 h-7 rounded-lg bg-slate-800 border border-white/5 flex items-center justify-center text-[10px] font-bold text-purple-400 uppercase">
                                    {getMemberName(uid).charAt(0)}
                                 </div>
                               ))}
                               {team.members.length > 4 && (
                                 <div className="w-7 h-7 rounded-lg bg-slate-900 border border-white/5 flex items-center justify-center text-[8px] font-bold text-slate-500">
                                    +{team.members.length - 4}
                                 </div>
                               )}
                            </div>
                         </div>
                      </div>
                   ))}
                </div>
              )}
           </section>

          {/* Operative Nexus Directory */}
          <section className="glass rounded-[3rem] border border-white/10 shadow-2xl overflow-hidden mt-10">
            <div className="p-8 border-b border-white/5 bg-white/5 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="text-left">
                <h3 className="font-bold flex items-center text-xl tracking-tight text-white">
                  <Users className="w-6 h-6 mr-3 text-blue-400" />
                  Operative Nexus
                </h3>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mt-1">Manage Status & Clearance Protocol</p>
              </div>
              <div className="relative w-full md:w-72">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input 
                  type="text" 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Filter by name/email profile..." 
                  className="w-full bg-slate-950 border border-white/10 rounded-2xl py-3.5 pl-11 pr-4 text-xs focus:border-blue-500 outline-none text-slate-300 shadow-inner" 
                />
              </div>
            </div>

            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-white/2 border-b border-white/5 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
                    <th className="px-8 py-6">Operative Identity</th>
                    <th className="px-6 py-6">Role Node</th>
                    <th className="px-6 py-6">Operational Status</th>
                    <th className="px-6 py-6 text-center">Clearance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-24 text-center opacity-20">
                        <Users className="w-16 h-16 mx-auto mb-4" />
                        <p className="font-bold uppercase tracking-[0.4em] text-xs">No operatives matching profile</p>
                      </td>
                    </tr>
                  ) : filteredUsers.map(u => (
                    <tr key={u.uid} className={`hover:bg-white/5 transition-all group ${!u.approved ? 'bg-orange-500/5' : ''}`}>
                      <td className="px-8 py-6">
                        <div className="flex items-center space-x-4">
                          <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold text-sm border shadow-lg ${u.uid === SYSTEM_ADMIN_UID ? 'bg-red-500/10 border-red-500/30 text-red-400' : 'bg-blue-500/10 border-blue-500/30 text-blue-400'}`}>
                            {u.fullName.charAt(0)}
                          </div>
                          <div>
                            <div className="flex items-center space-x-2">
                              <h4 className="font-bold text-white text-sm tracking-tight">{u.fullName}</h4>
                              {/* Fix: Wrapped Shield icon in a span to apply the title attribute, resolving the LucideProps type error */}
                              {u.uid === SYSTEM_ADMIN_UID && <span title="Root Admin"><Shield className="w-3.5 h-3.5 text-red-500" /></span>}
                            </div>
                            <p className="text-[10px] text-slate-500 font-mono tracking-tighter">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-6">
                        <select 
                          disabled={u.uid === SYSTEM_ADMIN_UID || loading === `role-${u.uid}`}
                          value={u.role}
                          onChange={(e) => handleUpdateRole(u.uid, e.target.value as UserRole)}
                          className={`bg-slate-900 border border-white/10 rounded-xl px-4 py-2 text-[10px] font-bold outline-none cursor-pointer hover:border-blue-500/50 transition-all ${u.role === UserRole.ADMIN ? 'text-red-400' : u.role === UserRole.SECRETARY ? 'text-purple-400' : 'text-blue-400'}`}
                        >
                          <option value={UserRole.MEMBER}>MEMBER</option>
                          <option value={UserRole.SECRETARY}>SECRETARY</option>
                          <option value={UserRole.ADMIN}>ADMIN</option>
                        </select>
                      </td>
                      <td className="px-6 py-6">
                        <select 
                          disabled={u.uid === SYSTEM_ADMIN_UID || loading === `status-${u.uid}`}
                          value={u.status}
                          onChange={(e) => handleUpdateStatus(u.uid, e.target.value as UserStatus)}
                          className={`bg-slate-900 border border-white/10 rounded-xl px-4 py-2 text-[10px] font-bold outline-none cursor-pointer hover:border-blue-500/50 transition-all ${u.status === UserStatus.ACTIVE ? 'text-green-400' : u.status === UserStatus.PENDING ? 'text-orange-400' : 'text-red-400'}`}
                        >
                          <option value={UserStatus.ACTIVE}>ACTIVE</option>
                          <option value={UserStatus.PENDING}>PENDING</option>
                          <option value={UserStatus.REJECTED}>REJECTED</option>
                        </select>
                      </td>
                      <td className="px-6 py-6 text-center">
                        <div className="flex flex-col items-center">
                          <button 
                            disabled={u.uid === SYSTEM_ADMIN_UID || loading === `approve-${u.uid}`}
                            onClick={() => handleToggleApproval(u.uid, u.approved)}
                            className={`relative inline-flex h-6 w-12 items-center rounded-full transition-all focus:outline-none shadow-inner ${u.approved ? 'bg-green-600 shadow-green-900/40' : 'bg-slate-800'}`}
                          >
                            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${u.approved ? 'translate-x-7 shadow-lg' : 'translate-x-1'}`} />
                          </button>
                          <span className={`mt-2 text-[8px] font-bold uppercase tracking-widest ${u.approved ? 'text-green-400' : 'text-slate-600'}`}>
                            {u.approved ? 'Authorized' : 'Unauthorized'}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
