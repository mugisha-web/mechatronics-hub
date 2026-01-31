
import React, { useState } from 'react';
import { Check, X, UserCheck, AlertCircle, ShieldAlert, Cog, UserPlus, Mail, User, Shield } from 'lucide-react';
import { UserProfile, UserRole, UserStatus } from '../types';
import { hubService } from '../services/hubService';

interface AdminPanelProps {
  pendingUsers: UserProfile[];
  onAction: () => void;
}

const AdminPanel: React.FC<AdminPanelProps> = ({ pendingUsers, onAction }) => {
  const [loading, setLoading] = useState<string | null>(null);
  const [showAddUser, setShowAddUser] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleApprove = async (uid: string) => {
    setLoading(uid);
    try {
      await hubService.approveUser(uid);
      onAction();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(null);
    }
  };

  const handleReject = async (uid: string) => {
    setLoading(uid);
    try {
      await hubService.rejectUser(uid);
      onAction();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(null);
    }
  };

  const handleAdminCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading('creating');
    setError(null);
    setSuccess(null);
    
    try {
      const form = e.target as HTMLFormElement;
      const fullName = (form.elements.namedItem('fullName') as HTMLInputElement).value;
      const email = (form.elements.namedItem('email') as HTMLInputElement).value;
      const role = (form.elements.namedItem('role') as HTMLSelectElement).value as UserRole;
      
      await hubService.adminCreateUser(fullName, email, role);
      setSuccess(`User ${fullName} created successfully with role ${role}.`);
      form.reset();
      onAction();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center space-x-3">
          <ShieldAlert className="w-8 h-8 text-red-500" />
          <h2 className="text-3xl font-bold font-heading">Admin Command Center</h2>
        </div>
        <button 
          onClick={() => setShowAddUser(!showAddUser)}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl font-bold text-sm transition-all ${showAddUser ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-900/40'}`}
        >
          {showAddUser ? <X className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
          <span>{showAddUser ? 'Cancel Entry' : 'Add New Operative'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Add User Form Section */}
          {showAddUser && (
            <div className="glass p-8 rounded-3xl animate-in fade-in slide-in-from-top-4 duration-300 border-2 border-blue-500/30">
              <h3 className="text-xl font-bold mb-6 flex items-center text-blue-400">
                <UserPlus className="w-5 h-5 mr-2" />
                Initialize New Node Profile
              </h3>
              
              {/* Fixed: Remove reference to undefined activeTab variable */}
              {error && (
                <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center space-x-3 text-red-400 text-sm">
                  <AlertCircle className="w-5 h-5 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="mb-6 p-4 bg-green-500/10 border border-green-500/20 rounded-xl flex items-center space-x-3 text-green-400 text-sm">
                  <Check className="w-5 h-5 flex-shrink-0" />
                  <span>{success}</span>
                </div>
              )}

              <form onSubmit={handleAdminCreateUser} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1 text-left block">Identity</label>
                  <div className="relative group">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input name="fullName" required placeholder="Full Name" className="w-full bg-slate-900 border border-slate-800 rounded-xl py-3 pl-11 pr-4 focus:ring-1 focus:ring-blue-500 outline-none text-sm transition-all" />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1 text-left block">Email Port</label>
                  <div className="relative group">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input name="email" type="email" required placeholder="Email Address" className="w-full bg-slate-900 border border-slate-800 rounded-xl py-3 pl-11 pr-4 focus:ring-1 focus:ring-blue-500 outline-none text-sm transition-all" />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1 text-left block">Access Level</label>
                  <div className="relative group">
                    <Shield className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <select name="role" required className="w-full bg-slate-900 border border-slate-800 rounded-xl py-3 pl-11 pr-4 focus:ring-1 focus:ring-blue-500 outline-none text-sm appearance-none transition-all">
                      <option value={UserRole.MEMBER}>Club Member</option>
                      <option value={UserRole.SECRETARY}>Executive Secretary</option>
                      <option value={UserRole.ADMIN}>System Administrator</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-end">
                  <button 
                    type="submit" 
                    disabled={loading === 'creating'}
                    className="w-full h-[46px] bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 rounded-xl font-bold text-sm text-white transition-all shadow-lg flex items-center justify-center"
                  >
                    {loading === 'creating' ? 'Syncing...' : 'Confirm Authorization'}
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="glass rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-white/10 bg-white/5 flex justify-between items-center">
              <h3 className="font-bold flex items-center">
                <UserCheck className="w-4 h-4 mr-2" />
                Pending Authorizations
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 text-xs font-bold">
                {pendingUsers.length} Requests
              </span>
            </div>
            
            <div className="divide-y divide-white/10 max-h-[600px] overflow-y-auto">
              {pendingUsers.length === 0 ? (
                <div className="p-12 text-center text-slate-500">
                  <Check className="w-12 h-12 mx-auto mb-4 opacity-20" />
                  <p>No pending registration requests</p>
                </div>
              ) : (
                pendingUsers.map(user => (
                  <div key={user.uid} className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors">
                    <div className="text-left">
                      <h4 className="font-bold text-white">{user.fullName}</h4>
                      <p className="text-sm text-slate-400">{user.email}</p>
                      <div className="flex items-center mt-1 space-x-2">
                         <span className={`text-[10px] px-2 rounded-full ${user.emailVerified ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
                           {user.emailVerified ? 'Email Verified' : 'Awaiting Verification'}
                         </span>
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <button 
                        disabled={loading === user.uid}
                        onClick={() => handleApprove(user.uid)}
                        className="p-2 bg-green-600 hover:bg-green-700 rounded-lg text-white transition-colors disabled:opacity-50"
                      >
                        <Check className="w-5 h-5" />
                      </button>
                      <button 
                        disabled={loading === user.uid}
                        onClick={() => handleReject(user.uid)}
                        className="p-2 bg-red-600 hover:bg-red-700 rounded-lg text-white transition-colors disabled:opacity-50"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="glass p-6 rounded-2xl">
            <h3 className="font-bold mb-4 flex items-center text-blue-400">
              <AlertCircle className="w-4 h-4 mr-2" />
              System Status
            </h3>
            <div className="space-y-4 text-left">
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Core Systems</span>
                <span className="text-green-400 font-bold">OPTIMAL</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Network Latency</span>
                <span className="text-blue-400 font-bold">12ms</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Database Load</span>
                <span className="text-yellow-400 font-bold">4.2%</span>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-6 rounded-2xl relative overflow-hidden group">
            <div className="relative z-10 text-left">
               <h3 className="font-bold text-white mb-2">Club Expansion</h3>
               <p className="text-sm text-blue-100 mb-4 opacity-80">
                 Registration activity is logged in real-time. Ensure prompt approval for new talent.
               </p>
               <button className="w-full py-2 bg-white text-blue-700 rounded-lg font-bold hover:bg-blue-50 transition-colors">
                 Export Member List
               </button>
            </div>
            <Cog className="absolute -bottom-4 -right-4 w-24 h-24 text-white/10 animate-gear group-hover:scale-110 transition-transform" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
