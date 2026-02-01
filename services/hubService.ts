
import { auth, db, googleProvider } from './firebase';
import { UserProfile, Project, AttendanceRecord, MeetingNote, UserStatus, UserRole, SessionTask, Team, ChatMessage } from '../types';

// The designated system administrator identity
export const SYSTEM_ADMIN_EMAIL = 'njyemugisha@gmail.com';
export const SYSTEM_ADMIN_UID = 'Dg8CXp0orYUdaM7ZrcPftItjjwf2';

export const hubService = {
  // Authentication
  async login(email: string, pass: string): Promise<UserProfile> {
    const creds = await auth.signInWithEmailAndPassword(email, pass);
    if (!creds.user) throw new Error('Authentication failed.');
    return this.getUserProfile(creds.user.uid);
  },

  async googleSignIn(): Promise<UserProfile> {
    const creds = await auth.signInWithPopup(googleProvider);
    if (!creds.user) throw new Error('Google Sign-In failed.');
    
    try {
      return await this.getUserProfile(creds.user.uid);
    } catch (e) {
      const isRootAdmin = (creds.user.email?.toLowerCase() === SYSTEM_ADMIN_EMAIL.toLowerCase()) || (creds.user.uid === SYSTEM_ADMIN_UID);
      
      const newUser: UserProfile = {
        uid: creds.user.uid,
        fullName: creds.user.displayName || 'Root Admin',
        email: (creds.user.email || '').toLowerCase(),
        role: isRootAdmin ? UserRole.ADMIN : UserRole.MEMBER,
        status: isRootAdmin ? UserStatus.ACTIVE : UserStatus.PENDING,
        approved: isRootAdmin, 
        emailVerified: true,
        createdAt: Date.now()
      };
      await db.collection('users').doc(creds.user.uid).set(newUser);
      return newUser;
    }
  },

  async register(fullName: string, email: string, pass: string): Promise<void> {
    const normalizedEmail = email.toLowerCase();
    const creds = await auth.createUserWithEmailAndPassword(normalizedEmail, pass);
    if (!creds.user) throw new Error('Registration failed.');
    
    const isRootAdmin = normalizedEmail === SYSTEM_ADMIN_EMAIL.toLowerCase();

    const newUser: UserProfile = {
      uid: creds.user.uid,
      fullName,
      email: normalizedEmail,
      role: isRootAdmin ? UserRole.ADMIN : UserRole.MEMBER,
      status: isRootAdmin ? UserStatus.ACTIVE : UserStatus.PENDING,
      approved: isRootAdmin,
      emailVerified: false,
      createdAt: Date.now()
    };
    
    await db.collection('users').doc(creds.user.uid).set(newUser);
    await creds.user.sendEmailVerification();
  },

  async getUserProfile(uid: string): Promise<UserProfile> {
    const doc = await db.collection('users').doc(uid).get();
    
    if (!doc.exists) {
      const user = auth.currentUser;
      if (user && user.email?.toLowerCase() === SYSTEM_ADMIN_EMAIL.toLowerCase()) {
        const adminProfile: UserProfile = {
          uid: uid,
          fullName: user.displayName || 'System Admin',
          email: user.email.toLowerCase(),
          role: UserRole.ADMIN,
          status: UserStatus.ACTIVE,
          approved: true,
          emailVerified: user.emailVerified,
          createdAt: Date.now()
        };
        await db.collection('users').doc(uid).set(adminProfile);
        return adminProfile;
      }
      throw new Error('User profile not found in cluster.');
    }
    
    const data = doc.data() as UserProfile;
    if (data.email?.toLowerCase() === SYSTEM_ADMIN_EMAIL.toLowerCase() && (!data.approved || data.role !== UserRole.ADMIN)) {
        const updates = { approved: true, role: UserRole.ADMIN, status: UserStatus.ACTIVE };
        await db.collection('users').doc(uid).update(updates);
        return { ...data, ...updates };
    }

    return { ...data, uid: data.uid || doc.id };
  },

  async logout(): Promise<void> {
    await auth.signOut();
  },

  // Chat
  async sendMessage(text: string, user: UserProfile) {
    if (!text.trim()) return;
    return db.collection('messages').add({
      userId: user.uid,
      userName: user.fullName,
      text: text,
      createdAt: Date.now()
    });
  },

  listenToMessages(callback: (messages: ChatMessage[]) => void) {
    return db.collection('messages')
      .orderBy('createdAt', 'desc')
      .limit(100)
      .onSnapshot(s => {
        const msgs = s.docs.map(d => ({ id: d.id, ...d.data() } as ChatMessage)).reverse();
        callback(msgs);
      });
  },

  // Admin/Staff Actions
  async approveUser(uid: string, role: UserRole = UserRole.MEMBER) {
    return db.collection('users').doc(uid).update({ 
      status: UserStatus.ACTIVE,
      approved: true,
      role: role
    });
  },

  async updateUserStatusAndApproval(uid: string, status: UserStatus, approved: boolean) {
    const doc = await db.collection('users').doc(uid).get();
    if (doc.exists && doc.data()?.email?.toLowerCase() === SYSTEM_ADMIN_EMAIL.toLowerCase()) {
      if (!approved || status !== UserStatus.ACTIVE) {
        throw new Error("Root Admin security protocols prevent deactivation.");
      }
    }
    return db.collection('users').doc(uid).update({ status, approved });
  },

  async updateUserRole(uid: string, role: UserRole) {
    const doc = await db.collection('users').doc(uid).get();
    if (doc.exists && doc.data()?.email?.toLowerCase() === SYSTEM_ADMIN_EMAIL.toLowerCase()) {
        throw new Error("Cannot change Root Admin's role.");
    }
    return db.collection('users').doc(uid).update({ role });
  },

  // Teams
  async createTeam(name: string, projectId: string, activeTask: string, members: string[]) {
    return db.collection('teams').add({
      name,
      projectId,
      activeTask,
      members,
      updatedAt: Date.now()
    });
  },

  // Fix: Added missing updateTeam method
  async updateTeam(id: string, updates: Partial<Team>) {
    return db.collection('teams').doc(id).update({
      ...updates,
      updatedAt: Date.now()
    });
  },

  async deleteTeam(teamId: string) {
    return db.collection('teams').doc(teamId).delete();
  },

  // Projects
  async createProject(name: string, description: string) {
    return db.collection('projects').add({
      name,
      description,
      level: 1,
      status: 'planning',
      createdAt: Date.now()
    });
  },

  async updateProject(id: string, updates: Partial<Project>) {
    return db.collection('projects').doc(id).update(updates);
  },

  // Tasks
  async addSessionTask(title: string, description: string) {
    return db.collection('tasks').add({
      title,
      description,
      status: 'pending',
      createdAt: Date.now(),
      createdBy: auth.currentUser?.uid || 'system'
    });
  },

  async updateTaskStatus(id: string, status: 'pending' | 'completed') {
    return db.collection('tasks').doc(id).update({ status });
  },

  async deleteTask(id: string) {
    return db.collection('tasks').doc(id).delete();
  },

  // Attendance
  async recordAttendance(userId: string, userName: string, status: 'present' | 'absent' | 'excused') {
    return db.collection('attendance').add({
      userId,
      userName,
      status,
      date: new Date().toLocaleDateString(),
      createdAt: Date.now()
    });
  },

  // Listeners
  listenToPendingUsers(callback: (users: UserProfile[]) => void) {
    return db.collection('users')
      .where('approved', '==', false)
      .where('status', '==', UserStatus.PENDING)
      .onSnapshot(s => {
        callback(s.docs.map(d => ({ ...d.data(), uid: d.id } as UserProfile)));
      });
  },

  listenToAllUsers(callback: (users: UserProfile[]) => void) {
    return db.collection('users')
      .onSnapshot(s => {
        callback(s.docs.map(d => ({ ...d.data(), uid: d.id } as UserProfile)));
      });
  },

  listenToProjects(callback: (projects: Project[]) => void) {
    return db.collection('projects').orderBy('createdAt', 'desc').onSnapshot(s => callback(s.docs.map(d => ({ id: d.id, ...d.data() } as Project))));
  },

  listenToTasks(callback: (tasks: SessionTask[]) => void) {
    return db.collection('tasks').orderBy('createdAt', 'desc').onSnapshot(s => callback(s.docs.map(d => ({ id: d.id, ...d.data() } as SessionTask))));
  },

  listenToTeams(callback: (teams: Team[]) => void) {
    return db.collection('teams').orderBy('updatedAt', 'desc').onSnapshot(s => callback(s.docs.map(d => ({ id: d.id, ...d.data() } as Team))));
  },

  listenToAttendance(callback: (records: AttendanceRecord[]) => void) {
    return db.collection('attendance').orderBy('createdAt', 'desc').onSnapshot(s => callback(s.docs.map(d => ({ id: d.id, ...d.data() } as AttendanceRecord))));
  },

  listenToMeetings(callback: (notes: MeetingNote[]) => void) {
    return db.collection('meetings').orderBy('createdAt', 'desc').onSnapshot(s => {
      callback(s.docs.map(d => ({ id: d.id, ...d.data() } as MeetingNote)));
    });
  }
};
