
import React, { useState, useEffect } from 'react';
import { Check, X, UserCheck, AlertCircle, ShieldAlert, Cog, UserPlus, Mail, User, Shield, Briefcase, Loader2, CheckCircle2, ChevronRight, Search, Users, Boxes, Trash2, ShieldCheck, ShieldX } from 'lucide-react';
import { UserProfile, UserRole, UserStatus, Team, Project } from '../types';
import { hubService, SYSTEM_ADMIN_UID } from '../services/hubService';

interface AdminPanelProps {
  pendingUsers: UserProfile[];
  onAction: () => void;
}

const AdminPanel: React.FC<AdminPanelProps> = ({ pendingUsers, onAction }) => {
  const [loading, setLoading] = useState<string | null>(null);
  const [showAddUser, setShowAddUser] = useState(false);
  const [showAddTeam, setShowAddTeam] = useState(false);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [allTeams, setAllTeams] = useState<Team[]>([]);
  const [allProjects, setAllProjects] = useState<Project[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  const [pendingRoles, setPendingRoles] = useState<Record<string, UserRole>>({});

  useEffect(() => {
    const unsubUsers = hubService.listenToAllUsers((users) => {
      setAllUsers(users);
    });
    const unsubTeams = hubService.listenToTeams(setAllTeams);
    const unsubProjects = hubService.listenToProjects(setAllProjects);
    
    return () => { unsubUsers(); unsubTeams(); unsubProjects(); };
  }, []);

  const handleApprove = async (uid: string) => {
    setLoading(uid);
    try {
      const selectedRole = pendingRoles[uid] || UserRole.MEMBER;
      await hubService.approveUser(uid, selectedRole);
      onAction();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(null);
    }
  };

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

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading('team-create');
    try {
      const form = e.target as HTMLFormElement;
      const name = (form.elements.namedItem('teamName') as HTMLInputElement).value;
      const projId = (form.elements.namedItem('projectId') as HTMLSelectElement).value;
      const task = (form.elements.namedItem('activeTask') as HTMLInputElement).value;
      
      const selectedMembers = Array.from(form.querySelectorAll('input[name="members"]:checked')).map((el: any) => el.value);
      
      if (selectedMembers.length === 0) throw new Error("Select at least one member.");

      await hubService.createTeam(name, projId, task, selectedMembers);
      setSuccess(`Squad ${name} activated.`);
      form.reset();
      setShowAddTeam(false);
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(null);
    }
  };

  const handleDeleteTeam = async (id: string) => {
    if (!confirm("Deactivate this squad node?")) return;
    try {
      await hubService.deleteTeam(id);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const filteredUsers = allUsers.filter(u => 
    u.fullName.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.email.toLowerCase().includes(searchTerm.toLowerCase())
  ).sort((a, b) => (a.status === UserStatus.PENDING ? -1 : 1));

  return (
    <div className="p-4 md:p-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10 text-left">
        <div className="flex items-center space-x-4">
          <div className="p-3 bg-red-500/10 rounded-2xl border border-red-500/20">
            <ShieldAlert className="w-8 h-8 text-red-500" />
          </div>
          <div>
            <h2 className="text-3xl font-bold font-heading tracking-tight">Admin Terminal</h2>
            <p className="text-slate-500 text-sm font-medium">System Control & Operative Clearance</p>
          </div>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={() => setShowAddTeam(!showAddTeam)}
            className="flex items-center justify-center space-x-2 px-6 py-3.5 bg-purple-600 text-white rounded-xl font-bold shadow-xl active:scale-95 transition-all"
          >
            <Boxes className="w-5 h-5" />
            <span className="uppercase tracking-widest text-[10px]">New Squad</span>
          </button>
          <button 
            onClick={() => setShowAddUser(!showAddUser)}
            className="flex items-center justify-center space-x-2 px-6 py-3.5 bg-blue-600 text-white rounded-xl font-bold shadow-xl active:scale-95 transition-all"
          >
            <UserPlus className="w-5 h-5" />
            <span className="uppercase tracking-widest text-[10px]">Invite User</span>
          </button>
        </div>
      </div>

      {(error || success) && (
        <div className={`mb-8 p-5 rounded-2xl flex items-center space-x-4 animate-in slide-in-from-top-2 border ${error ? 'bg-red-500/10 border-red-500/20 text-red-400' : 'bg-green-500/10 border-green-500/20 text-green-400'}`}>
          {error ? <AlertCircle className="w-6 h-6" /> : <CheckCircle2 className="w-6 h-6" />}
          <p className="font-bold text-xs uppercase tracking-widest">{error || success}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-12 space-y-10">
          
          {/* Team Creation Form */}
          {showAddTeam && (
            <div className="glass p-8 rounded-[2.5rem] border-2 border-purple-500/30 animate-in zoom-in-95 duration-300 max-w-4xl mx-auto">
               <h3 className="text-xl font-bold mb-6 flex items-center text-purple-400 uppercase tracking-widest">
                <Boxes className="w-6 h-6 mr-3" />
                Configure Squad Node
              </h3>
              <form onSubmit={handleCreateTeam} className="space-y-6">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2 text-left">
                       <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-2">Squad Identity</label>
                       <input name="teamName" required placeholder="e.g. Robotics Unit A" className="w-full bg-slate-900 border border-white/10 rounded-xl py-3 px-4 focus:border-purple-500 outline-none text-white" />
                    </div>
                    <div className="space-y-2 text-left">
                       <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-2">Assign Project</label>
                       <select name="projectId" required className="w-full bg-slate-900 border border-white/10 rounded-xl py-3 px-4 focus:border-purple-500 outline-none text-white">
                          {allProjects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                       </select>
                    </div>
                 </div>
                 <div className="space-y-2 text-left">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-2">Temporary Objective (Task)</label>
                    <input name="activeTask" required placeholder="e.g. Debugging LIDAR sensors" className="w-full bg-slate-900 border border-white/10 rounded-xl py-3 px-4 focus:border-purple-500 outline-none text-white" />
                 </div>
                 <div className="space-y-2 text-left">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-2">Select Teammates</label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-h-40 overflow-y-auto custom-scrollbar p-3 bg-slate-950/50 rounded-xl border border-white/5">
                       {allUsers.filter(u => u.status === UserStatus.ACTIVE).map(u => (
                         <label key={u.uid} className="flex items-center space-x-2 p-2 hover:bg-white/5 rounded-lg cursor-pointer transition-colors group">
                           <input type="checkbox" name="members" value={u.uid} className="w-4 h-4 accent-purple-500 rounded border-white/10 bg-slate-900" />
                           <span className="text-xs text-slate-400 group-hover:text-white truncate">{u.fullName}</span>
                         </label>
                       ))}
                    </div>
                 </div>
                 <button type="submit" disabled={loading === 'team-create'} className="w-full bg-purple-600 py-4 rounded-xl font-bold flex items-center justify-center space-x-2 hover:bg-purple-500 transition-all shadow-xl">
                   {loading === 'team-create' ? <Loader2 className="animate-spin w-5 h-5" /> : <Check className="w-5 h-5" />}
                   <span className="uppercase tracking-widest text-[10px]">Deploy Squad</span>
                 </button>
              </form>
            </div>
          )}

          {/* Operative Directory - Detailed Controls */}
          <section className="glass rounded-[3rem] border border-white/10 shadow-2xl overflow-hidden">
            <div className="p-8 border-b border-white/5 bg-white/5 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="text-left">
                <h3 className="font-bold flex items-center text-xl tracking-tight">
                  <Users className="w-6 h-6 mr-3 text-blue-400" />
                  Operative Nexus
                </h3>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mt-1">Manage Status & Clearance</p>
              </div>
              <div className="relative w-full md:w-64">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input 
                  type="text" 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Filter by name/email..." 
                  className="w-full bg-slate-950 border border-white/10 rounded-2xl py-3 pl-11 pr-4 text-xs focus:border-blue-500 outline-none text-slate-300 shadow-inner" 
                />
              </div>
            </div>

            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-white/2 border-b border-white/5 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
                    <th className="px-8 py-5">Operative Identity</th>
                    <th className="px-6 py-5">Role Node</th>
                    <th className="px-6 py-5">Operational Status</th>
                    <th className="px-6 py-5 text-center">Clearance (Approved)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-20 text-center opacity-30">
                        <Users className="w-12 h-12 mx-auto mb-4" />
                        <p className="font-bold uppercase tracking-widest text-xs">No operatives matching search profile</p>
                      </td>
                    </tr>
                  ) : filteredUsers.map(u => (
                    <tr key={u.uid} className={`hover:bg-white/5 transition-all group ${!u.approved ? 'bg-orange-500/5' : ''}`}>
                      <td className="px-8 py-6">
                        <div className="flex items-center space-x-4">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm border ${u.uid === SYSTEM_ADMIN_UID ? 'bg-red-500/10 border-red-500/20 text-red-400' : 'bg-blue-500/10 border-blue-500/20 text-blue-400'}`}>
                            {u.fullName.charAt(0)}
                          </div>
                          <div>
                            <div className="flex items-center space-x-2">
                              <h4 className="font-bold text-white text-sm">{u.fullName}</h4>
                              {u.uid === SYSTEM_ADMIN_UID && <Shield className="w-3.5 h-3.5 text-red-500" title="Root Admin" />}
                            </div>
                            <p className="text-[10px] text-slate-500 font-mono">{u.email}</p>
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
                        <div className="flex items-center space-x-3">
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
                        </div>
                      </td>
                      <td className="px-6 py-6 text-center">
                        <div className="flex flex-col items-center">
                          <button 
                            disabled={u.uid === SYSTEM_ADMIN_UID || loading === `approve-${u.uid}`}
                            onClick={() => handleToggleApproval(u.uid, u.approved)}
                            className={`relative inline-flex h-6 w-12 items-center rounded-full transition-colors focus:outline-none ${u.approved ? 'bg-green-600' : 'bg-slate-800'}`}
                          >
                            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${u.approved ? 'translate-x-7' : 'translate-x-1'}`} />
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
