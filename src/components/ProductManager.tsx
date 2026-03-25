import React, { useState } from 'react';
import { X, Plus, Trash2, Edit2, Package, Image as ImageIcon, Clipboard } from 'lucide-react';
import { Product, Category, UserRole } from '../types';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, addDoc, deleteDoc, doc, updateDoc } from 'firebase/firestore';

interface ProductManagerProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  categories: Category[];
  userRole: UserRole;
}

export const ProductManager: React.FC<ProductManagerProps> = ({ isOpen, onClose, products, categories, userRole }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('');
  const [image, setImage] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const canAdd = userRole === 'ADMIN' || userRole === 'ADDER' || userRole === 'EDITOR';
  const canEdit = userRole === 'ADMIN' || userRole === 'EDITOR';
  const canDelete = userRole === 'ADMIN';

  if (!isOpen) return null;

  const compressImage = (base64Str: string): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = base64Str;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 800;
        const MAX_HEIGHT = 800;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      };
    });
  };

  const handlePaste = async (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    const text = e.clipboardData.getData('text');

    // Handle image blobs
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const blob = items[i].getAsFile();
        if (blob) {
          const reader = new FileReader();
          reader.onload = async (event) => {
            if (event.target?.result) {
              const compressed = await compressImage(event.target.result as string);
              setImage(compressed);
            }
          };
          reader.readAsDataURL(blob);
          return;
        }
      }
    }

    // Handle image URLs
    if (text && (text.startsWith('http') || text.startsWith('data:image'))) {
      if (text.match(/\.(jpeg|jpg|gif|png|webp)$/) || text.startsWith('data:image')) {
        if (text.startsWith('data:image')) {
          const compressed = await compressImage(text);
          setImage(compressed);
        } else {
          setImage(text);
        }
      }
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async (event) => {
        if (event.target?.result) {
          const compressed = await compressImage(event.target.result as string);
          setImage(compressed);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !price) return;

    const productData = {
      name,
      price: parseFloat(price),
      category: category || categories[0]?.name || 'Geral',
      image: image || null,
    };

    try {
      if (editingId) {
        await updateDoc(doc(db, 'products', editingId), productData);
      } else {
        await addDoc(collection(db, 'products'), productData);
      }
      resetForm();
    } catch (error) {
      handleFirestoreError(error, editingId ? OperationType.UPDATE : OperationType.CREATE, 'products');
    }
  };

  const resetForm = () => {
    setName('');
    setPrice('');
    setCategory('');
    setImage('');
    setEditingId(null);
    setIsAdding(false);
  };

  const handleEdit = (p: Product) => {
    if (!canEdit) return;
    setName(p.name);
    setPrice(p.price.toString());
    setCategory(p.category || '');
    setImage(p.image || '');
    setEditingId(p.id);
    setIsAdding(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Deseja excluir este produto?')) {
      try {
        await deleteDoc(doc(db, 'products', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, 'products');
      }
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="bg-[#0091EA] p-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Package size={24} />
            <h2 className="text-lg font-bold uppercase tracking-wider">Gestão de Produtos</h2>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-white/10 rounded-full transition-colors">
            <X size={24} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {isAdding && (
            <form onSubmit={handleSubmit} className="bg-gray-50 p-6 rounded-xl border-2 border-dashed border-gray-200 mb-8 flex flex-col gap-4">
              <h3 className="font-bold text-gray-700 uppercase text-sm">{editingId ? 'Editar Produto' : 'Novo Produto'}</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-500 uppercase">Nome do Produto</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full border-b-2 border-gray-200 py-2 focus:border-[#0091EA] outline-none bg-transparent font-medium"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-500 uppercase">Preço Unitário (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full border-b-2 border-gray-200 py-2 focus:border-[#0091EA] outline-none bg-transparent font-bold text-xl"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-500 uppercase">Categoria</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full border-b-2 border-gray-200 py-2 focus:border-[#0091EA] outline-none bg-transparent font-medium"
                  >
                    {categories.length === 0 ? (
                      <option value="">Nenhuma categoria disponível</option>
                    ) : (
                      <>
                        <option value="">Selecione...</option>
                        {categories.map(c => (
                          <option key={c.id} value={c.name}>{c.name}</option>
                        ))}
                      </>
                    )}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5 md:col-span-2">
                  <label className="text-xs font-bold text-gray-500 uppercase flex items-center gap-2">
                    <ImageIcon size={14} /> Imagem do Produto (Cole ou Selecione)
                  </label>
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileSelect} 
                    accept="image/*" 
                    className="hidden" 
                  />
                  <div 
                    onPaste={handlePaste}
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full border-2 border-dashed border-gray-200 rounded-lg p-4 flex flex-col items-center justify-center gap-2 hover:border-[#0091EA] transition-colors cursor-pointer bg-white min-h-[140px] group"
                  >
                    {image ? (
                      <div className="relative">
                        <img src={image} alt="Preview" className="h-24 w-24 object-cover rounded-lg shadow-md" />
                        <button 
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setImage(''); }}
                          className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-lg hover:bg-red-600 transition-colors"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="bg-gray-50 p-3 rounded-full text-gray-400 group-hover:text-[#0091EA] group-hover:bg-[#0091EA]/10 transition-colors">
                          <ImageIcon size={32} />
                        </div>
                        <div className="text-center">
                          <p className="text-xs font-bold text-gray-600 uppercase">Clique para selecionar</p>
                          <p className="text-[10px] text-gray-400 font-medium mt-1">ou cole uma imagem (Ctrl+V)</p>
                        </div>
                      </>
                    )}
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

          {canAdd && !isAdding && (
            <button
              onClick={() => setIsAdding(true)}
              className="w-full py-4 border-2 border-dashed border-[#0091EA] text-[#0091EA] rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-[#0091EA]/5 transition-colors mb-8"
            >
              <Plus size={20} />
              ADICIONAR NOVO PRODUTO
            </button>
          )}

          <div className="flex flex-col gap-2">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Produtos Cadastrados ({products.length})</h3>
            <div className="grid grid-cols-1 gap-3">
              {products.map((p) => (
                <div key={p.id} className="bg-white border border-gray-100 rounded-xl p-4 flex items-center justify-between shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center text-gray-300">
                      {p.image ? (
                        <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                      ) : (
                        <ImageIcon size={20} />
                      )}
                    </div>
                    <div className="flex flex-col">
                      <span className="font-bold text-gray-800 uppercase">{p.name}</span>
                      <span className="text-xs text-gray-400 font-medium">{p.category || 'Geral'}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <span className="font-black text-[#4CAF50] text-lg">
                      R$ {p.price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </span>
                    <div className="flex items-center gap-2">
                      {canEdit && (
                        <button onClick={() => handleEdit(p)} className="p-2 text-blue-500 hover:bg-blue-50 rounded-full transition-colors">
                          <Edit2 size={18} />
                        </button>
                      )}
                      {canDelete && (
                        <button onClick={() => handleDelete(p.id)} className="p-2 text-red-500 hover:bg-red-50 rounded-full transition-colors">
                          <Trash2 size={18} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {products.length === 0 && !isAdding && (
                <div className="text-center py-10 text-gray-400">
                  <p>Nenhum produto cadastrado ainda.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
