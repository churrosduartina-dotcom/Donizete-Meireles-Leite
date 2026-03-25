import React, { useState, useEffect } from 'react';
import { X, User, Shield, Trash2, UserPlus } from 'lucide-react';
import { UserProfile, UserRole } from '../types';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, onSnapshot, doc, updateDoc, deleteDoc, setDoc } from 'firebase/firestore';

interface UserRoleManagerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const UserRoleManager: React.FC<UserRoleManagerProps> = ({ isOpen, onClose }) => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('VIEWER');

  useEffect(() => {
    if (!isOpen) return;
    const unsubscribe = onSnapshot(collection(db, 'users'), (snapshot) => {
      const data = snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() } as UserProfile));
      setUsers(data);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'users');
    });
    return () => unsubscribe();
  }, [isOpen]);

  if (!isOpen) return null;

  const handleUpdateRole = async (uid: string, role: UserRole) => {
    try {
      await updateDoc(doc(db, 'users', uid), { role });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'users');
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail) return;
    
    try {
      const userRef = doc(collection(db, 'users'));
      await setDoc(userRef, {
        email: newEmail.toLowerCase(),
        role: newRole,
        uid: userRef.id
      });
      setNewEmail('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'users');
    }
  };

  const handleDeleteUser = async (uid: string) => {
    if (confirm('Remover este usuário?')) {
      try {
        await deleteDoc(doc(db, 'users', uid));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, 'users');
      }
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="bg-[#0091EA] p-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield size={24} />
            <h2 className="text-lg font-bold uppercase tracking-wider">Gestão de Usuários</h2>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-white/10 rounded-full transition-colors">
            <X size={24} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <form onSubmit={handleAddUser} className="bg-gray-50 p-6 rounded-xl border-2 border-dashed border-gray-200 mb-8 flex flex-col gap-4">
            <h3 className="font-bold text-gray-700 uppercase text-sm flex items-center gap-2">
              <UserPlus size={16} /> Convidar Usuário
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase">E-mail do Usuário</label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="exemplo@email.com"
                  className="w-full border-b-2 border-gray-200 py-2 focus:border-[#0091EA] outline-none bg-transparent font-medium"
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase">Nível de Acesso</label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as UserRole)}
                  className="w-full border-b-2 border-gray-200 py-2 focus:border-[#0091EA] outline-none bg-transparent font-medium"
                >
                  <option value="VIEWER">SOMENTE VER</option>
                  <option value="ADDER">VER E ADICIONAR PRODUTOS</option>
                  <option value="EDITOR">VER E EDITAR PRODUTOS</option>
                  <option value="ADMIN">ADMINISTRADOR</option>
                </select>
              </div>
            </div>
            <button
              type="submit"
              className="w-full bg-[#0091EA] py-3 rounded-lg font-bold text-white shadow-md hover:bg-[#0081D5] transition-all mt-2"
            >
              ADICIONAR USUÁRIO
            </button>
          </form>

          <div className="flex flex-col gap-2">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Usuários Ativos ({users.length})</h3>
            <div className="grid grid-cols-1 gap-3">
              {users.map((u) => (
                <div key={u.uid} className="bg-white border border-gray-100 rounded-xl p-4 flex items-center justify-between shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center text-gray-400">
                      <User size={20} />
                    </div>
                    <div className="flex flex-col">
                      <span className="font-bold text-gray-800">{u.email}</span>
                      <span className="text-[10px] font-black text-[#0091EA] uppercase tracking-tighter">{u.role}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <select
                      value={u.role}
                      onChange={(e) => handleUpdateRole(u.uid, e.target.value as UserRole)}
                      className="text-xs font-bold border rounded px-2 py-1 outline-none focus:border-[#0091EA]"
                    >
                      <option value="VIEWER">SOMENTE VER</option>
                      <option value="ADDER">VER E ADICIONAR</option>
                      <option value="EDITOR">VER E EDITAR</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>
                    <button 
                      onClick={() => handleDeleteUser(u.uid)}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-full transition-colors"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
