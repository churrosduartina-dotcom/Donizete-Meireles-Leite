import React, { useState, useEffect, useRef } from 'react';
import { X, Plus, Trash2, Edit2, Settings, Package, MapPin, Phone, CreditCard, Store, LogIn, Image as ImageIcon, Upload } from 'lucide-react';
import { Account, Category, Product, StoreSettings } from '../types';
import { auth, signIn } from '../firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface AddTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'income' | 'expense';
  accounts: Account[];
  categories: Category[];
  products: Product[];
  onSave: (transaction: any) => void;
}

export const AddTransactionModal: React.FC<AddTransactionModalProps> = ({ isOpen, onClose, type, accounts, categories, products, onSave }) => {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [accountId, setAccountId] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 16));
  const [notes, setNotes] = useState('');
  const [showProductList, setShowProductList] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setDescription('');
      setAmount('');
      setAccountId(accounts[0]?.id || '');
      // Set initial category to the first available category for the type
      setCategory(categories[0]?.name || '');
      setDate(new Date().toISOString().slice(0, 16));
      setNotes('');
      setShowProductList(false);
    }
  }, [isOpen, accounts, categories]);

  if (!isOpen) return null;

  const handleSelectProduct = (p: Product) => {
    setDescription(p.name);
    setAmount(p.price.toString());
    if (p.category) setCategory(p.category);
    setShowProductList(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!description || !amount || !accountId) {
      return;
    }

    // If no category is selected but categories exist, use the first one
    let finalCategory = category;
    if (!finalCategory && categories.length > 0) {
      finalCategory = categories[0].name;
    }

    // If still no category and it's required by the app logic, use a default
    if (!finalCategory) {
      finalCategory = 'Geral';
    }

    const transactionData: any = {
      description,
      amount: parseFloat(amount.replace(',', '.')),
      accountId,
      category: finalCategory,
      type,
      date: new Date(date).toISOString(),
    };

    if (notes.trim()) {
      transactionData.notes = notes.trim();
    }

    onSave(transactionData);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200 max-h-[90vh] flex flex-col">
        <div className={cn(
          "p-4 text-white flex items-center justify-between shrink-0",
          type === 'income' ? "bg-[#4CAF50]" : "bg-[#F44336]"
        )}>
          <h2 className="text-lg font-bold uppercase tracking-wider">
            {type === 'income' ? 'Nova Receita' : 'Nova Despesa'}
          </h2>
          <button onClick={onClose} className="p-1 hover:bg-white/10 rounded-full transition-colors">
            <X size={24} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-5 overflow-y-auto">
          {type === 'income' && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowProductList(!showProductList)}
                className="w-full flex items-center justify-center gap-2 py-2 bg-gray-100 rounded-lg text-xs font-bold text-gray-600 hover:bg-gray-200 transition-colors"
              >
                <Package size={16} />
                {showProductList ? 'FECHAR LISTA DE PRODUTOS' : 'SELECIONAR PRODUTO'}
              </button>
              {showProductList && (
                <div className="absolute top-full left-0 right-0 z-10 bg-white border border-gray-200 rounded-lg shadow-xl mt-1 max-h-48 overflow-y-auto">
                  {products.map(p => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectProduct(p)}
                      className="w-full px-4 py-3 text-left hover:bg-gray-50 flex justify-between items-center border-b border-gray-100 last:border-0"
                    >
                      <span className="text-sm font-bold text-gray-700">{p.name}</span>
                      <span className="text-sm font-black text-[#4CAF50]">R$ {p.price.toFixed(2)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Descrição</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex: Venda de Churros"
              className="w-full border-b-2 border-gray-200 py-2 focus:border-[#0091EA] outline-none transition-colors font-medium"
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Valor (R$)</label>
            <input
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0,00"
              className="w-full border-b-2 border-gray-200 py-2 focus:border-[#0091EA] outline-none transition-colors font-bold text-2xl"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Conta</label>
              <select
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="w-full border-b-2 border-gray-200 py-2 focus:border-[#0091EA] outline-none transition-colors font-medium bg-transparent"
                required
              >
                {accounts.map(a => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Categoria</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full border-b-2 border-gray-200 py-2 focus:border-[#0091EA] outline-none transition-colors font-medium bg-transparent"
                required
              >
                {categories.length === 0 ? (
                  <option value="" disabled>Nenhuma categoria disponível</option>
                ) : (
                  <>
                    <option value="" disabled>Selecione...</option>
                    {categories.map(c => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </>
                )}
              </select>
              {categories.length === 0 && (
                <p className="text-[10px] text-red-500 font-bold uppercase mt-1">
                  Cadastre categorias no menu lateral primeiro!
                </p>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Data e Hora</label>
            <input
              type="datetime-local"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full border-b-2 border-gray-200 py-2 focus:border-[#0091EA] outline-none transition-colors font-medium"
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Observações (Opcional)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Pagamento via PIX"
              className="w-full border-b-2 border-gray-200 py-2 focus:border-[#0091EA] outline-none transition-colors font-medium resize-none h-20"
            />
          </div>
          <button
            type="submit"
            className={cn(
              "w-full py-4 rounded-lg font-bold text-white shadow-lg transition-all active:scale-95 mt-4",
              type === 'income' ? "bg-[#4CAF50] hover:bg-[#43A047]" : "bg-[#F44336] hover:bg-[#E53935]"
            )}
          >
            SALVAR
          </button>
        </form>
      </div>
    </div>
  );
};

interface StoreSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: StoreSettings;
  onSave: (settings: StoreSettings) => void;
}

export const StoreSettingsModal: React.FC<StoreSettingsModalProps> = ({ isOpen, onClose, settings, onSave }) => {
  const [name, setName] = useState(settings.name);
  const [whatsapp, setWhatsapp] = useState(settings.whatsapp);
  const [pix, setPix] = useState(settings.pix);
  const [address, setAddress] = useState(settings.address);
  const [logo, setLogo] = useState(settings.logo || '');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogo(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const blob = items[i].getAsFile();
        if (blob) {
          const reader = new FileReader();
          reader.onloadend = () => {
            setLogo(reader.result as string);
          };
          reader.readAsDataURL(blob);
        }
      }
    }
  };

  useEffect(() => {
    if (isOpen) {
      setName(settings.name);
      setWhatsapp(settings.whatsapp);
      setPix(settings.pix);
      setAddress(settings.address);
      setLogo(settings.logo || '');
    }
  }, [isOpen, settings]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({ ...settings, name, whatsapp, pix, address, logo });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200 max-h-[90vh] flex flex-col">
        <div className="bg-[#0091EA] p-6 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <Settings size={24} />
            <h2 className="text-xl font-bold uppercase tracking-wider">Configurações da Loja</h2>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-white/10 rounded-full transition-colors">
            <X size={24} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-5 overflow-y-auto">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2">
              <Store size={14} /> Nome da Loja
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: MEC POP"
              className="w-full border-b-2 border-gray-200 py-2 focus:border-[#0091EA] outline-none transition-colors font-bold text-lg"
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2">
              <Phone size={14} /> WhatsApp para Pedidos
            </label>
            <input
              type="text"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="Ex: 5511999999999"
              className="w-full border-b-2 border-gray-200 py-2 focus:border-[#0091EA] outline-none transition-colors font-medium"
              required
            />
            <p className="text-[10px] text-gray-400">Inclua o código do país e DDD (apenas números)</p>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2">
              <CreditCard size={14} /> Chave PIX
            </label>
            <input
              type="text"
              value={pix}
              onChange={(e) => setPix(e.target.value)}
              placeholder="Ex: CPF, E-mail ou Celular"
              className="w-full border-b-2 border-gray-200 py-2 focus:border-[#0091EA] outline-none transition-colors font-medium"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2">
              <MapPin size={14} /> Endereço da Loja
            </label>
            <textarea
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Ex: Rua das Flores, 123 - Centro"
              className="w-full border-b-2 border-gray-200 py-2 focus:border-[#0091EA] outline-none transition-colors font-medium resize-none h-20"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center justify-between">
              <span className="flex items-center gap-2"><ImageIcon size={14} /> Logotipo da Loja</span>
              <span className="text-[9px] text-gray-400">Dica: Você pode colar (Ctrl+V) uma imagem aqui</span>
            </label>
            
            <div 
              onPaste={handlePaste}
              className="relative group cursor-pointer"
            >
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-32 border-2 border-dashed border-gray-200 rounded-xl flex flex-col items-center justify-center gap-2 hover:border-[#0091EA] hover:bg-blue-50 transition-all overflow-hidden bg-gray-50"
              >
                {logo ? (
                  <img src={logo} alt="Preview" className="w-full h-full object-contain p-2" />
                ) : (
                  <>
                    <Upload size={24} className="text-gray-400 group-hover:text-[#0091EA]" />
                    <span className="text-xs font-bold text-gray-400 group-hover:text-[#0091EA]">Clique para enviar ou cole a imagem</span>
                  </>
                )}
              </div>
              {logo && (
                <button 
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLogo('');
                  }}
                  className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full shadow-lg hover:bg-red-600 transition-colors"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/*"
              className="hidden"
            />
            
            <div className="mt-2">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1 block">Ou cole a URL da imagem</label>
              <input
                type="text"
                value={logo}
                onChange={(e) => setLogo(e.target.value)}
                placeholder="https://exemplo.com/logo.png"
                className="w-full border-b border-gray-200 py-1 focus:border-[#0091EA] outline-none transition-colors text-xs font-medium"
              />
            </div>
          </div>
          <button
            type="submit"
            className="w-full bg-[#0091EA] py-4 rounded-xl font-bold text-white shadow-lg hover:bg-[#0081D5] transition-all active:scale-95 mt-4"
          >
            SALVAR CONFIGURAÇÕES
          </button>
        </form>
      </div>
    </div>
  );
};

interface AdminLoginProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const AdminLogin: React.FC<AdminLoginProps> = ({ isOpen, onClose, onSuccess }) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [user] = useAuthState(auth);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === 'D.272168m') {
      onSuccess();
      onClose();
      setPassword('');
      setError('');
    } else {
      setError('Senha incorreta');
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={onClose} />
      <div className="relative w-full max-w-sm bg-white rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="bg-gray-900 p-6 text-white flex flex-col items-center gap-4">
          <div className="w-16 h-16 bg-white/10 rounded-full flex items-center justify-center">
            <Settings size={32} className="text-gray-400" />
          </div>
          <div className="text-center">
            <h2 className="text-xl font-bold">Acesso Restrito</h2>
            <p className="text-sm text-gray-400">Digite a senha ou entre com Google</p>
          </div>
        </div>
        <div className="p-8 flex flex-col gap-6">
          {!user && (
            <button 
              onClick={() => {
                signIn();
                onClose();
              }}
              className="w-full bg-white border-2 border-gray-200 text-gray-700 py-4 rounded-xl font-bold flex items-center justify-center gap-3 hover:bg-gray-50 transition-all active:scale-95"
            >
              <LogIn size={20} />
              ENTRAR COM GOOGLE
            </button>
          )}
          
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-gray-200" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 text-gray-400 font-bold">Ou use a senha</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Senha ADM"
                className="w-full bg-gray-100 border-2 border-transparent focus:border-[#0091EA] focus:bg-white rounded-xl px-4 py-4 outline-none transition-all font-bold text-center tracking-widest text-lg"
                autoFocus
                required
              />
              {error && <p className="text-red-500 text-xs font-bold text-center uppercase tracking-wider">{error}</p>}
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-4 rounded-xl font-bold text-gray-500 hover:bg-gray-100 transition-colors"
              >
                CANCELAR
              </button>
              <button
                type="submit"
                className="flex-1 bg-[#0091EA] py-4 rounded-xl font-bold text-white shadow-lg hover:bg-[#0081D5] transition-all active:scale-95"
              >
                ENTRAR
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
