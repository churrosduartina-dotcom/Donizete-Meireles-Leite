import React, { useState } from 'react';
import { X, Plus, Trash2, Edit2, Tag } from 'lucide-react';
import { Category, UserRole } from '../types';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, addDoc, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface CategoryManagerProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  userRole: UserRole;
}

export const CategoryManager: React.FC<CategoryManagerProps> = ({ isOpen, onClose, categories, userRole }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<'income' | 'expense' | 'both'>('expense');
  const [editingId, setEditingId] = useState<string | null>(null);

  const isAdmin = userRole === 'ADMIN';

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !type) return;

    const categoryData = {
      name: name.trim(),
      type,
    };

    try {
      if (editingId) {
        await updateDoc(doc(db, 'categories', editingId), categoryData);
      } else {
        await addDoc(collection(db, 'categories'), categoryData);
      }
      resetForm();
    } catch (error) {
      handleFirestoreError(error, editingId ? OperationType.UPDATE : OperationType.CREATE, 'categories');
    }
  };

  const resetForm = () => {
    setName('');
    setType('expense');
    setEditingId(null);
    setIsAdding(false);
  };

  const handleEdit = (c: Category) => {
    if (!isAdmin) return;
    setName(c.name);
    setType(c.type);
    setEditingId(c.id);
    setIsAdding(true);
  };

  const handleDelete = async (id: string) => {
    if (!isAdmin) return;
    if (confirm('Deseja excluir esta categoria?')) {
      try {
        await deleteDoc(doc(db, 'categories', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, 'categories');
      }
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="bg-[#0091EA] p-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Tag size={24} />
            <h2 className="text-lg font-bold uppercase tracking-wider">Gestão de Categorias</h2>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-white/10 rounded-full transition-colors">
            <X size={24} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {isAdding && (
            <form onSubmit={handleSubmit} className="bg-gray-50 p-6 rounded-xl border-2 border-dashed border-gray-200 mb-8 flex flex-col gap-4">
              <h3 className="font-bold text-gray-700 uppercase text-sm">{editingId ? 'Editar Categoria' : 'Nova Categoria'}</h3>
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-500 uppercase">Nome da Categoria</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: Alimentação"
                    className="w-full border-b-2 border-gray-200 py-2 focus:border-[#0091EA] outline-none bg-transparent font-medium"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-500 uppercase">Tipo de Transação</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['income', 'expense', 'both'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setType(t)}
                        className={cn(
                          "py-2 rounded-lg text-[10px] font-bold uppercase transition-all border-2",
                          type === t 
                            ? "bg-[#0091EA] text-white border-[#0091EA]" 
                            : "bg-white text-gray-400 border-gray-100 hover:border-gray-200"
                        )}
                      >
                        {t === 'income' ? 'Receita' : t === 'expense' ? 'Despesa' : 'Ambos'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex gap-3 mt-4">
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex-1 py-3 rounded-lg font-bold text-gray-500 hover:bg-gray-200 transition-colors"
                >
                  CANCELAR
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-[#4CAF50] py-3 rounded-lg font-bold text-white shadow-md hover:bg-[#43A047] transition-all"
                >
                  {editingId ? 'ATUALIZAR' : 'CADASTRAR'}
                </button>
              </div>
            </form>
          )}

          {isAdmin && !isAdding && (
            <button
              onClick={() => setIsAdding(true)}
              className="w-full py-4 border-2 border-dashed border-[#0091EA] text-[#0091EA] rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-[#0091EA]/5 transition-colors mb-8"
            >
              <Plus size={20} />
              ADICIONAR NOVA CATEGORIA
            </button>
          )}

          <div className="flex flex-col gap-2">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Categorias Cadastradas ({categories.length})</h3>
            <div className="flex flex-col gap-2">
              {categories.map((c) => (
                <div key={c.id} className="bg-white border border-gray-100 rounded-xl p-4 flex items-center justify-between shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex flex-col">
                    <span className="font-bold text-gray-800 uppercase">{c.name}</span>
                    <span className={cn(
                      "text-[10px] font-black uppercase tracking-tighter",
                      c.type === 'income' ? "text-[#4CAF50]" : c.type === 'expense' ? "text-[#F44336]" : "text-[#0091EA]"
                    )}>
                      {c.type === 'income' ? 'Receita' : c.type === 'expense' ? 'Despesa' : 'Ambos'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {isAdmin && (
                      <>
                        <button onClick={() => handleEdit(c)} className="p-2 text-blue-500 hover:bg-blue-50 rounded-full transition-colors">
                          <Edit2 size={18} />
                        </button>
                        <button onClick={() => handleDelete(c.id)} className="p-2 text-red-500 hover:bg-red-50 rounded-full transition-colors">
                          <Trash2 size={18} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
              {categories.length === 0 && !isAdding && (
                <div className="text-center py-10 text-gray-400">
                  <p>Nenhuma categoria cadastrada ainda.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
