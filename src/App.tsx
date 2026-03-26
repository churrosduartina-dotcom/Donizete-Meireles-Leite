import React, { useState, useEffect, useMemo } from 'react';
import { db, auth, signIn, testConnection, handleFirestoreError, OperationType } from './firebase';
import { collection, query, onSnapshot, addDoc, serverTimestamp, orderBy, limit, getDocs, doc, setDoc, where, deleteDoc } from 'firebase/firestore';
import { useAuthState } from 'react-firebase-hooks/auth';
import { Layout, Sidebar } from './components/Layout';
import { Summary, FilterBar } from './components/Summary';
import { TransactionList } from './components/TransactionList';
import { AddTransactionModal, AdminLogin, StoreSettingsModal } from './components/Modals';
import { ProductManager } from './components/ProductManager';
import { CategoryManager } from './components/CategoryManager';
import { UserRoleManager } from './components/UserRoleManager';
import { CustomerStore } from './components/CustomerStore';
import { FinancialCharts } from './components/FinancialCharts';
import { DetailedReports } from './components/DetailedReports';
import { ShareModal } from './components/ShareModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OrderManager } from './components/OrderManager';
import { Account, Transaction, Category, FilterType, Product, StoreSettings, UserRole, UserProfile, Order } from './types';
import { startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear, isWithinInterval, parseISO } from 'date-fns';
import { LogIn, Wallet, ShoppingCart } from 'lucide-react';


export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}

function AppContent() {
  const [user, loading] = useAuthState(auth);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [activeFilter, setActiveFilter] = useState<FilterType>('Todos');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isProductManagerOpen, setIsProductManagerOpen] = useState(false);
  const [isCategoryManagerOpen, setIsCategoryManagerOpen] = useState(false);
  const [isOrderManagerOpen, setIsOrderManagerOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [view, setView] = useState<'admin' | 'store' | 'dashboard' | 'reports'>('store');
  const [addModalType, setAddModalType] = useState<'income' | 'expense'>('income');
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isUserManagerOpen, setIsUserManagerOpen] = useState(false);
  const [userRole, setUserRole] = useState<UserRole>('VIEWER');
  const isAdmin = userRole === 'ADMIN';
  const canAdd = userRole === 'ADMIN' || userRole === 'ADDER' || userRole === 'EDITOR';
  const [storeSettings, setStoreSettings] = useState<StoreSettings>({
    id: 'default',
    name: 'MEC POP',
    whatsapp: '',
    pix: '',
    address: '',
    logo: ''
  });

  // Initial data setup
  useEffect(() => {
    testConnection();
    if (!user) return;

    const setupInitialData = async () => {
      try {
        const accountsSnap = await getDocs(collection(db, 'accounts'));
        if (accountsSnap.empty) {
          const defaultAccounts = [
            { name: 'Banco Inter', balance: 0 },
            { name: 'BATATA CHIPS', balance: 0 },
            { name: 'ECO CHURROS', balance: 0 },
            { name: 'Livro Caixa', balance: 0 },
            { name: 'MecDonys', balance: 0 },
          ];
          for (const acc of defaultAccounts) {
            await addDoc(collection(db, 'accounts'), acc);
          }
        }

        const categoriesSnap = await getDocs(collection(db, 'categories'));
        if (categoriesSnap.empty) {
          const defaultCategories = [
            { name: 'Vendas', type: 'income' },
            { name: 'Suprimentos', type: 'expense' },
            { name: 'Serviços', type: 'expense' },
            { name: 'Gastos Aleatórios', type: 'expense' },
            { name: 'Gastos do dia a dia', type: 'expense' },
            { name: 'Retirada de Lucro', type: 'expense' },
            { name: 'Investimento', type: 'both' },
          ];
          for (const cat of defaultCategories) {
            await addDoc(collection(db, 'categories'), cat);
          }
        }

        const productsSnap = await getDocs(collection(db, 'products'));
        if (productsSnap.empty) {
          const defaultProducts = [
            { name: 'CHURROS DOCE DE LEITE', price: 8.50, category: 'Vendas' },
            { name: 'CHURROS CHOCOLATE', price: 9.50, category: 'Vendas' },
          ];
          for (const prod of defaultProducts) {
            await addDoc(collection(db, 'products'), prod);
          }
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, 'initial_setup');
      }
    };

    setupInitialData();
  }, [user]);

  // Public Listeners (Store Data)
  useEffect(() => {
    const qCategories = query(collection(db, 'categories'));
    const unsubscribeCategories = onSnapshot(qCategories, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category));
      setCategories(data);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'categories');
    });

    const qProducts = query(collection(db, 'products'), orderBy('name', 'asc'));
    const unsubscribeProducts = onSnapshot(qProducts, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      setProducts(data);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'products');
    });

    const qSettings = query(collection(db, 'settings'));
    const unsubscribeSettings = onSnapshot(qSettings, (snapshot) => {
      if (!snapshot.empty) {
        const data = { id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as StoreSettings;
        setStoreSettings(data);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'settings');
    });

    return () => {
      unsubscribeCategories();
      unsubscribeProducts();
      unsubscribeSettings();
    };
  }, []);

  // Private Listeners (Admin/User Data)
  useEffect(() => {
    if (!user) {
      setUserRole('VIEWER');
      return;
    }

    // Check if user is the default admin
    const defaultAdminEmail = 'jdr.eletrica@gmail.com';

    // Listen for user profile in Firestore
    const userRef = query(collection(db, 'users'), where('email', '==', user.email?.toLowerCase()));
    const unsubscribeUser = onSnapshot(userRef, async (snapshot) => {
      if (!snapshot.empty) {
        const profile = snapshot.docs[0].data() as UserProfile;
        setUserRole(profile.role);
      } else {
        // If not found, create a viewer profile
        const isDefaultAdmin = user.email?.toLowerCase() === defaultAdminEmail.toLowerCase();
        const role: UserRole = isDefaultAdmin ? 'ADMIN' : 'VIEWER';
        
        try {
          await setDoc(doc(db, 'users', user.uid), {
            uid: user.uid,
            email: user.email?.toLowerCase(),
            role: role,
            displayName: user.displayName
          });
          setUserRole(role);
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, 'users');
        }
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'users');
    });

    const qTransactions = query(collection(db, 'transactions'), orderBy('date', 'desc'));
    const unsubscribeTransactions = onSnapshot(qTransactions, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Transaction));
      setTransactions(data);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'transactions');
    });

    const qAccounts = query(collection(db, 'accounts'));
    const unsubscribeAccounts = onSnapshot(qAccounts, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Account));
      setAccounts(data);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'accounts');
    });

    const qOrders = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    const unsubscribeOrders = onSnapshot(qOrders, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order));
      setOrders(data);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'orders');
    });

    return () => {
      unsubscribeUser();
      unsubscribeTransactions();
      unsubscribeAccounts();
      unsubscribeOrders();
    };
  }, [user]);

  // Filtering logic
  const filteredTransactions = useMemo(() => {
    const now = new Date();
    let interval: { start: Date; end: Date } | null = null;

    switch (activeFilter) {
      case 'Diariamente':
        interval = { start: startOfDay(now), end: endOfDay(now) };
        break;
      case 'Semanal':
        interval = { start: startOfWeek(now), end: endOfWeek(now) };
        break;
      case 'Mensalmente':
        interval = { start: startOfMonth(now), end: endOfMonth(now) };
        break;
      case 'Anual':
        interval = { start: startOfYear(now), end: endOfYear(now) };
        break;
      default:
        return transactions;
    }

    return transactions.filter(t => isWithinInterval(parseISO(t.date), interval!));
  }, [transactions, activeFilter]);

  // Totals
  const totals = useMemo(() => {
    return filteredTransactions.reduce((acc, t) => {
      if (t.type === 'income') acc.received += t.amount;
      else acc.paid += t.amount;
      return acc;
    }, { received: 0, paid: 0 });
  }, [filteredTransactions]);

  const handleAddTransaction = async (data: any) => {
    try {
      if (!isAdmin && !canAdd) {
        throw new Error('Você não tem permissão para adicionar transações.');
      }
      
      await addDoc(collection(db, 'transactions'), {
        ...data,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'transactions');
    }
  };

  const handleDeleteTransaction = async (id: string) => {
    if (confirm('Deseja excluir esta transação?')) {
      try {
        await deleteDoc(doc(db, 'transactions', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, 'transactions');
      }
    }
  };

  const handleShareWhatsApp = () => {
    const formatCurrency = (value: number) => {
      return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
    };

    const dateStr = new Date().toLocaleDateString('pt-BR');
    const message = `*Relatório Financeiro - ${storeSettings.name}*%0A` +
      `*Data:* ${dateStr}%0A` +
      `*Período:* ${activeFilter}%0A%0A` +
      `🟢 *Total Recebido:* ${formatCurrency(totals.received)}%0A` +
      `🔴 *Total Pago:* ${formatCurrency(totals.paid)}%0A` +
      `💰 *Saldo:* ${formatCurrency(totals.received - totals.paid)}%0A%0A` +
      `_Gerado via ${storeSettings.name} App_`;

    window.open(`https://wa.me/?text=${message}`, '_blank');
  };

  const handleSaveSettings = async (newSettings: StoreSettings) => {
    try {
      const settingsRef = collection(db, 'settings');
      const q = query(settingsRef);
      const snapshot = await getDocs(q);
      
      if (snapshot.empty) {
        await addDoc(settingsRef, newSettings);
      } else {
        await setDoc(doc(db, 'settings', snapshot.docs[0].id), newSettings);
      }
      setStoreSettings(newSettings);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'settings');
    }
  };

  return (
    <ErrorBoundary>
      {view === 'store' && (
        <CustomerStore 
          products={products} 
          categories={categories} 
          settings={storeSettings}
          onBack={() => setView('admin')} 
          onOpenAdmin={() => setIsAdminModalOpen(true)}
        />
      )}

      {view === 'dashboard' && (
        <Layout 
          title="Dashboard" 
          onOpenSidebar={() => setIsSidebarOpen(true)}
          onOpenAddTransaction={(type) => {
            setAddModalType(type);
            setIsAddModalOpen(true);
          }}
          onOpenAdmin={() => setIsAdminModalOpen(true)}
          onOpenUsers={() => setIsUserManagerOpen(true)}
          onOpenCategories={() => setIsCategoryManagerOpen(true)}
          onOpenOrders={() => setIsOrderManagerOpen(true)}
          onOpenShare={() => setIsShareModalOpen(true)}
          isAdmin={isAdmin}
          canAdd={canAdd}
        >
          <FinancialCharts transactions={transactions} filter={activeFilter} />
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50">
            <button 
              onClick={() => setView('admin')}
              className="bg-[#0091EA] text-white px-6 py-2 rounded-full font-bold shadow-xl flex items-center gap-2"
            >
              <Wallet size={20} />
              Voltar para Lista
            </button>
          </div>
          <Sidebar 
            isOpen={isSidebarOpen} 
            onClose={() => setIsSidebarOpen(false)} 
            onAdminClick={() => setIsAdminModalOpen(true)}
            onOpenProducts={() => setIsProductManagerOpen(true)}
            onOpenCategories={() => setIsCategoryManagerOpen(true)}
            onOpenOrders={() => { setIsOrderManagerOpen(true); setIsSidebarOpen(false); }}
            onOpenStore={() => { setView('store'); setIsSidebarOpen(false); }}
            onOpenDashboard={() => { setView('dashboard'); setIsSidebarOpen(false); }}
            onOpenReports={() => { setView('reports'); setIsSidebarOpen(false); }}
            onOpenShare={() => { setIsShareModalOpen(true); setIsSidebarOpen(false); }}
            onOpenSettings={() => { setIsSettingsModalOpen(true); setIsSidebarOpen(false); }}
            onOpenUsers={() => { setIsUserManagerOpen(true); setIsSidebarOpen(false); }}
            isAdmin={isAdmin}
          />
        </Layout>
      )}

      {view === 'reports' && (
        <DetailedReports 
          transactions={transactions} 
          categories={categories}
          onBack={() => setView('admin')} 
        />
      )}

      {view === 'admin' && (
        <>
          {loading ? (
            <div className="min-h-screen bg-[#0091EA] flex flex-col items-center justify-center text-white gap-4">
              <div className="w-16 h-16 border-4 border-white border-t-transparent rounded-full animate-spin" />
              <p className="font-bold uppercase tracking-widest text-sm animate-pulse">Carregando MEC POP...</p>
            </div>
          ) : !user ? (
            <div className="min-h-screen bg-[#0091EA] flex flex-col items-center justify-center p-6 text-white text-center gap-8">
              <div className="w-32 h-32 bg-white rounded-3xl shadow-2xl flex items-center justify-center overflow-hidden animate-bounce">
                {storeSettings.logo ? (
                  <img src={storeSettings.logo} alt="Logo" className="w-full h-full object-contain p-2" referrerPolicy="no-referrer" />
                ) : (
                  <Wallet size={48} className="text-[#0091EA]" />
                )}
              </div>
              <div className="flex flex-col gap-2">
                <h1 className="text-4xl font-black uppercase tracking-tighter">MEC POP</h1>
                <p className="text-white/80 font-medium">Livro Caixa & Gestão Financeira</p>
              </div>
              <div className="flex flex-col gap-4 w-full max-w-xs">
                <button 
                  onClick={signIn}
                  className="w-full bg-white text-[#0091EA] px-8 py-4 rounded-2xl font-black text-lg shadow-xl hover:bg-gray-100 transition-all active:scale-95 flex items-center justify-center gap-3"
                >
                  <LogIn size={24} />
                  ENTRAR COM GOOGLE
                </button>
                <p className="text-[10px] text-white/50 font-bold uppercase tracking-widest">
                  Se o login falhar, verifique se o domínio da Vercel está em "Domínios Autorizados" no Firebase Console (Authentication → Settings).
                </p>
              </div>
              <div className="mt-8">
                <button 
                  onClick={() => setView('store')}
                  className="text-white/60 hover:text-white text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2"
                >
                  <ShoppingCart size={16} />
                  Ver Loja (Cliente)
                </button>
              </div>
            </div>
          ) : (
            <>
              <Layout 
                title={storeSettings.name} 
                onOpenSidebar={() => setIsSidebarOpen(true)}
                onOpenAddTransaction={(type) => {
                  setAddModalType(type);
                  setIsAddModalOpen(true);
                }}
                onOpenAdmin={() => setIsAdminModalOpen(true)}
                onOpenUsers={() => setIsUserManagerOpen(true)}
                onOpenCategories={() => setIsCategoryManagerOpen(true)}
                onOpenOrders={() => setIsOrderManagerOpen(true)}
                onOpenShare={() => setIsShareModalOpen(true)}
                isAdmin={isAdmin}
                canAdd={canAdd}
              >
                <FilterBar activeFilter={activeFilter} onFilterChange={setActiveFilter} />
                <TransactionList 
                  transactions={filteredTransactions} 
                  accounts={accounts} 
                  onDeleteTransaction={handleDeleteTransaction}
                  isAdmin={isAdmin}
                />
                <Summary 
                  totalReceived={totals.received} 
                  totalPaid={totals.paid} 
                  balance={totals.received - totals.paid} 
                  onShareWhatsApp={handleShareWhatsApp}
                />
              </Layout>

              <Sidebar 
                isOpen={isSidebarOpen} 
                onClose={() => setIsSidebarOpen(false)} 
                onAdminClick={() => setIsAdminModalOpen(true)}
                onOpenProducts={() => setIsProductManagerOpen(true)}
                onOpenCategories={() => setIsCategoryManagerOpen(true)}
                onOpenOrders={() => { setIsOrderManagerOpen(true); setIsSidebarOpen(false); }}
                onOpenStore={() => { setView('store'); setIsSidebarOpen(false); }}
                onOpenDashboard={() => { setView('dashboard'); setIsSidebarOpen(false); }}
                onOpenReports={() => { setView('reports'); setIsSidebarOpen(false); }}
                onOpenShare={() => { setIsShareModalOpen(true); setIsSidebarOpen(false); }}
                onOpenSettings={() => { setIsSettingsModalOpen(true); setIsSidebarOpen(false); }}
                onOpenUsers={() => { setIsUserManagerOpen(true); setIsSidebarOpen(false); }}
                isAdmin={isAdmin}
              />

              <ShareModal 
                isOpen={isShareModalOpen} 
                onClose={() => setIsShareModalOpen(false)} 
                storeName={storeSettings.name} 
              />

              <AddTransactionModal 
                isOpen={isAddModalOpen} 
                onClose={() => setIsAddModalOpen(false)}
                type={addModalType}
                accounts={accounts}
                categories={categories.filter(c => !c.type || c.type === addModalType || c.type === 'both')}
                products={products}
                onSave={handleAddTransaction}
              />

              {accounts.length === 0 && user && isAdmin && (
                <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] bg-yellow-100 border-2 border-yellow-400 p-4 rounded-xl shadow-2xl flex flex-col gap-2 max-w-sm animate-bounce">
                  <p className="text-sm font-bold text-yellow-800">⚠️ Nenhuma conta encontrada!</p>
                  <p className="text-xs text-yellow-700">O sistema está tentando configurar os dados iniciais. Por favor, aguarde ou recarregue.</p>
                </div>
              )}

              <ProductManager 
                isOpen={isProductManagerOpen}
                onClose={() => setIsProductManagerOpen(false)}
                products={products}
                categories={categories}
                userRole={userRole}
              />

              <CategoryManager
                isOpen={isCategoryManagerOpen}
                onClose={() => setIsCategoryManagerOpen(false)}
                categories={categories}
                userRole={userRole}
              />

              <OrderManager 
                isOpen={isOrderManagerOpen}
                onClose={() => setIsOrderManagerOpen(false)}
                orders={orders}
                settings={storeSettings}
              />

              <UserRoleManager
                isOpen={isUserManagerOpen}
                onClose={() => setIsUserManagerOpen(false)}
              />

              <AdminLogin 
                isOpen={isAdminModalOpen} 
                onClose={() => setIsAdminModalOpen(false)}
                onSuccess={() => {
                  setUserRole('ADMIN');
                  setIsSettingsModalOpen(true);
                }}
              />

              <StoreSettingsModal
                isOpen={isSettingsModalOpen}
                onClose={() => setIsSettingsModalOpen(false)}
                settings={storeSettings}
                onSave={handleSaveSettings}
              />
            </>
          )}
        </>
      )}
    </ErrorBoundary>
  );
}
