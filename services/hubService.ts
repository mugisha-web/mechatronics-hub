
import { auth, db, googleProvider } from './firebase';
import { UserProfile, Project, AttendanceRecord, MeetingNote, UserStatus, UserRole, SessionTask } from '../types';

// The designated system administrator UID
const SYSTEM_ADMIN_UID = 'Dg8CXp0orYUdaM7ZrcPftItjjwf2';

/**
 * hubService wraps the data logic using real Firebase SDK calls.
 */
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
      const isAdmin = creds.user.uid === SYSTEM_ADMIN_UID;
      const newUser: UserProfile = {
        uid: creds.user.uid,
        fullName: creds.user.displayName || 'Google User',
        email: creds.user.email || '',
        role: isAdmin ? UserRole.ADMIN : UserRole.MEMBER,
        status: isAdmin ? UserStatus.ACTIVE : UserStatus.PENDING,
        emailVerified: true,
        createdAt: Date.now()
      };
      await db.collection('users').doc(creds.user.uid).set(newUser);
      return newUser;
    }
  },

  async register(fullName: string, email: string, pass: string): Promise<void> {
    const creds = await auth.createUserWithEmailAndPassword(email, pass);
    if (!creds.user) throw new Error('Registration failed.');
    
    const isAdmin = creds.user.uid === SYSTEM_ADMIN_UID;
    const newUser: UserProfile = {
      uid: creds.user.uid,
      fullName,
      email,
      role: isAdmin ? UserRole.ADMIN : UserRole.MEMBER,
      status: isAdmin ? UserStatus.ACTIVE : UserStatus.PENDING,
      emailVerified: false,
      createdAt: Date.now()
    };
    
    await db.collection('users').doc(creds.user.uid).set(newUser);
    await creds.user.sendEmailVerification();
  },

  async getUserProfile(uid: string): Promise<UserProfile> {
    const doc = await db.collection('users').doc(uid).get();
    if (!doc.exists) {
      if (uid === SYSTEM_ADMIN_UID) {
        const user = auth.currentUser;
        const adminProfile: UserProfile = {
          uid: uid,
          fullName: user?.displayName || 'System Admin',
          email: user?.email || 'njyemugisha@gmail.com',
          role: UserRole.ADMIN,
          status: UserStatus.ACTIVE,
          emailVerified: user?.emailVerified || false,
          createdAt: Date.now()
        };
        await db.collection('users').doc(uid).set(adminProfile);
        return adminProfile;
      }
      throw new Error('User profile not found in database.');
    }
    
    const data = doc.data() as UserProfile;
    // Ensure Super Admin always has correct role and status in DB
    if (uid === SYSTEM_ADMIN_UID && (data.role !== UserRole.ADMIN || data.status !== UserStatus.ACTIVE)) {
      const updatedData = { ...data, role: UserRole.ADMIN, status: UserStatus.ACTIVE };
      await db.collection('users').doc(uid).update({ role: UserRole.ADMIN, status: UserStatus.ACTIVE });
      return updatedData;
    }
    return { ...data, uid: data.uid || doc.id };
  },

  async logout(): Promise<void> {
    await auth.signOut();
  },

  // Admin/Staff Actions
  async approveUser(uid: string) {
    if (!uid) throw new Error("Missing target UID for approval.");
    return db.collection('users').doc(uid).update({ status: UserStatus.ACTIVE });
  },

  async rejectUser(uid: string) {
    if (!uid) throw new Error("Missing target UID for rejection.");
    return db.collection('users').doc(uid).update({ status: UserStatus.REJECTED });
  },

  async adminCreateUser(fullName: string, email: string, role: UserRole) {
    const tempUid = `invited-${Date.now()}`;
    const newUser: UserProfile = {
      uid: tempUid,
      fullName,
      email,
      role,
      status: UserStatus.ACTIVE,
      emailVerified: true,
      createdAt: Date.now()
    };
    return db.collection('users').doc(tempUid).set(newUser);
  },

  // Project Management
  async createProject(name: string, description: string) {
    return db.collection('projects').add({
      name,
      description,
      level: 1,
      status: 'planning',
      createdAt: Date.now()
    });
  },

  async updateProject(projectId: string, updates: Partial<Project>) {
    return db.collection('projects').doc(projectId).update(updates);
  },

  // Session Tasks
  async addSessionTask(title: string, description: string) {
    const user = auth.currentUser;
    return db.collection('tasks').add({
      title,
      description,
      status: 'pending',
      createdAt: Date.now(),
      createdBy: user?.displayName || user?.email || 'Admin'
    });
  },

  async updateTaskStatus(taskId: string, status: 'pending' | 'completed') {
    return db.collection('tasks').doc(taskId).update({ status });
  },

  async deleteTask(taskId: string) {
    return db.collection('tasks').doc(taskId).delete();
  },

  // Attendance Management
  async recordAttendance(userId: string, userName: string, status: 'present' | 'absent' | 'excused') {
    return db.collection('attendance').add({
      userId,
      userName,
      status,
      date: new Date().toLocaleDateString(),
      createdAt: Date.now()
    });
  },

  // Real-time Listeners with robust UID handling
  listenToPendingUsers(callback: (users: UserProfile[]) => void) {
    return db.collection('users').where('status', '==', UserStatus.PENDING).onSnapshot(s => {
      callback(s.docs.map(d => {
        const data = d.data();
        return { ...data, uid: data.uid || d.id } as UserProfile;
      }));
    });
  },

  listenToProjects(callback: (projects: Project[]) => void) {
    return db.collection('projects').orderBy('createdAt', 'desc').onSnapshot(s => callback(s.docs.map(d => ({ id: d.id, ...d.data() } as Project))));
  },

  listenToTasks(callback: (tasks: SessionTask[]) => void) {
    return db.collection('tasks').orderBy('createdAt', 'desc').onSnapshot(s => callback(s.docs.map(d => ({ id: d.id, ...d.data() } as SessionTask))));
  },

  listenToMeetings(callback: (meetings: MeetingNote[]) => void) {
    return db.collection('meetings').orderBy('createdAt', 'desc').onSnapshot(s => callback(s.docs.map(d => ({ id: d.id, ...d.data() } as MeetingNote))));
  },

  listenToAttendance(callback: (records: AttendanceRecord[]) => void) {
    return db.collection('attendance').orderBy('createdAt', 'desc').onSnapshot(s => callback(s.docs.map(d => ({ id: d.id, ...d.data() } as AttendanceRecord))));
  }
};
