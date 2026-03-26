import React, { useState, useMemo, useEffect } from 'react';
import { Search, ShoppingCart, ChevronLeft, Star, Clock, MapPin, Filter, Grid, List as ListIcon, Settings, MessageCircle, Store } from 'lucide-react';
import { Product, Category, StoreSettings, DeliveryType } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { db } from '../firebase';
import { collection, addDoc } from 'firebase/firestore';

interface CustomerStoreProps {
  products: Product[];
  categories: Category[];
  settings: StoreSettings;
  onBack: () => void;
  onOpenAdmin: () => void;
}

export const CustomerStore: React.FC<CustomerStoreProps> = ({ products, categories, settings, onBack, onOpenAdmin }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [cart, setCart] = useState<{ product: Product; quantity: number }[]>(() => {
    try {
      const savedCart = localStorage.getItem('mecpop_cart');
      if (!savedCart) return [];
      const parsed = JSON.parse(savedCart);
      if (!Array.isArray(parsed)) return [];
      // Filter out invalid items
      return parsed.filter(item => item && item.product && typeof item.product.price === 'number');
    } catch (error) {
      console.error('Error loading cart from localStorage:', error);
      return [];
    }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryType, setDeliveryType] = useState<DeliveryType>('RETIRADA');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem('mecpop_cart', JSON.stringify(cart));
    } catch (error) {
      console.error('Error saving cart to localStorage:', error);
    }
  }, [cart]);

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === 'Todos' || p.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [products, searchQuery, selectedCategory]);

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        return prev.map(item => 
          item.product.id === product.id 
            ? { ...item, quantity: item.quantity + 1 } 
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.product.id !== productId));
  };

  const cartTotal = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleCheckout = async () => {
    if (!settings.whatsapp) {
      alert('A loja ainda não configurou o WhatsApp para pedidos.');
      return;
    }

    if (!customerName || !customerPhone) {
      alert('Por favor, preencha seu nome e telefone.');
      return;
    }

    const orderData = {
      customerName,
      customerPhone,
      deliveryType,
      deliveryAddress: deliveryType === 'ENTREGA' ? deliveryAddress : '',
      items: cart.map(item => ({
        productId: item.product.id,
        name: item.product.name,
        price: item.product.price,
        quantity: item.quantity
      })),
      total: cartTotal,
      status: 'PENDENTE',
      createdAt: new Date().toISOString()
    };

    try {
      // Save order to Firestore for admin tracking
      await addDoc(collection(db, 'orders'), orderData);
      
      const itemsList = cart.map(item => 
        `• ${item.quantity}x ${item.product.name} - R$ ${(item.product.price * item.quantity).toFixed(2)}`
      ).join('%0A');

      const deliveryInfo = deliveryType === 'ENTREGA' 
        ? `*Endereço de Entrega:* ${deliveryAddress}%0A`
        : deliveryType === 'RETIRADA'
          ? `*Tipo:* Retirada na Loja%0A*Endereço da Loja:* ${settings.address || 'Consultar'}%0A`
          : `*Tipo:* Consumir no Local%0A`;

      const message = `*Novo Pedido - ${settings.name}*%0A%0A` +
        `*Cliente:* ${customerName}%0A` +
        `*Telefone:* ${customerPhone}%0A` +
        `*Opção:* ${deliveryType}%0A` +
        deliveryInfo +
        `%0A*Itens:*%0A${itemsList}%0A%0A` +
        `*Total:* R$ ${cartTotal.toFixed(2)}%0A%0A` +
        (settings.pix ? `*Chave PIX:* ${settings.pix}%0A%0A` : '') +
        `_Pedido gerado via App_`;

      window.open(`https://wa.me/${settings.whatsapp}?text=${message}`, '_blank');
      setCart([]);
      setIsCartOpen(false);
      setIsCheckingOut(false);
      setCustomerName('');
      setCustomerPhone('');
    } catch (error) {
      console.error('Error saving order:', error);
      alert('Erro ao processar pedido. Tente novamente.');
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f5f5] flex flex-col font-sans">
      {/* Header - Shopee Style */}
      <header className="bg-[#ee4d2d] text-white sticky top-0 z-50">
        <div className="p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <button onClick={onBack} className="p-1">
                <ChevronLeft size={28} />
              </button>
              <button onClick={onOpenAdmin} className="p-1 opacity-50 hover:opacity-100 transition-opacity">
                <Settings size={20} />
              </button>
              {settings.whatsapp && (
                <a 
                  href={`https://wa.me/${settings.whatsapp}`} 
                  target="_blank" 
                  rel="noreferrer"
                  className="p-1 opacity-50 hover:opacity-100 transition-opacity"
                >
                  <MessageCircle size={20} />
                </a>
              )}
            </div>
            <div className="flex-1 relative">
              <input
                type="text"
                placeholder="Buscar no MEC POP..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white text-gray-800 rounded-sm py-2 px-10 text-sm outline-none"
              />
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            </div>
            <button onClick={() => setIsCartOpen(true)} className="relative p-1">
              <ShoppingCart size={26} />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-white text-[#ee4d2d] text-[10px] font-bold px-1.5 py-0.5 rounded-full border border-[#ee4d2d]">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Categories Scroll */}
        <div className="flex overflow-x-auto no-scrollbar bg-white text-gray-600 border-b border-gray-200">
          <button
            onClick={() => setSelectedCategory('Todos')}
            className={`px-6 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
              selectedCategory === 'Todos' ? 'border-[#ee4d2d] text-[#ee4d2d]' : 'border-transparent'
            }`}
          >
            Todos
          </button>
          {categories.map(cat => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.name)}
              className={`px-6 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                selectedCategory === cat.name ? 'border-[#ee4d2d] text-[#ee4d2d]' : 'border-transparent'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </header>

      {/* Banner / Store Info */}
      <div className="bg-white p-4 mb-2 flex items-center gap-4 shadow-sm">
        <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center overflow-hidden border-2 border-gray-100">
          {settings.logo ? (
            <img src={settings.logo} alt="Logo" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
          ) : (
            <Store size={32} className="text-[#ee4d2d]" />
          )}
        </div>
        <div className="flex-1">
          <h1 className="font-bold text-lg text-gray-800">{settings.name} - Loja Oficial</h1>
          <div className="flex items-center gap-3 text-xs text-gray-500 mt-1">
            <span className="flex items-center gap-1"><Star size={12} className="text-yellow-500 fill-yellow-500" /> 4.9 (2.5k)</span>
            <span className="flex items-center gap-1"><Clock size={12} /> 15-30 min</span>
            <span className="flex items-center gap-1 text-[#ee4d2d] font-bold"><MapPin size={12} /> {settings.address || 'Endereço não informado'}</span>
          </div>
        </div>
        <button className="border border-[#ee4d2d] text-[#ee4d2d] px-4 py-1.5 rounded-sm text-sm font-bold uppercase">
          Seguir
        </button>
      </div>

      {/* Product Grid */}
      <main className="flex-1 p-2">
        <div className="grid grid-cols-2 gap-2">
          {filteredProducts.map((product) => (
            <motion.div
              layout
              key={product.id}
              className="bg-white rounded-sm shadow-sm overflow-hidden flex flex-col"
            >
              <div className="aspect-square bg-gray-100 relative overflow-hidden">
                <img
                  src={product.image || `https://picsum.photos/seed/${product.name}/400/400`}
                  alt={product.name}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                {product.price > 50 && (
                  <div className="absolute top-0 right-0 bg-[#ee4d2d] text-white text-[10px] font-bold px-2 py-1 uppercase">
                    Oferta
                  </div>
                )}
              </div>
              <div className="p-2 flex flex-col flex-1">
                <h3 className="text-sm text-gray-800 line-clamp-2 mb-2 h-10 font-medium">
                  {product.name}
                </h3>
                <div className="mt-auto">
                  <div className="flex items-baseline gap-1">
                    <span className="text-[10px] text-[#ee4d2d] font-bold">R$</span>
                    <span className="text-lg text-[#ee4d2d] font-bold">
                      {product.price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-[10px] text-gray-400">1.2k vendidos</span>
                    <button
                      onClick={() => addToCart(product)}
                      className="bg-[#ee4d2d] text-white p-1.5 rounded-full shadow-sm active:scale-90 transition-transform"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {filteredProducts.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-gray-400">
            <Search size={48} className="mb-4 opacity-20" />
            <p>Nenhum produto encontrado</p>
          </div>
        )}

        {/* Store Info Footer */}
        <div className="mt-8 bg-white p-6 rounded-sm shadow-sm border-t border-gray-100">
          <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2 uppercase text-xs tracking-widest">
            <MapPin size={16} className="text-[#ee4d2d]" />
            Localização da Loja
          </h3>
          <div className="bg-gray-50 p-4 rounded-lg border border-gray-100">
            <p className="text-sm text-gray-600 leading-relaxed font-medium">
              {settings.address || 'Endereço não informado. Entre em contato via WhatsApp para mais informações.'}
            </p>
            {settings.whatsapp && (
              <a 
                href={`https://wa.me/${settings.whatsapp}?text=Olá, como faço para chegar na loja?`}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-2 text-[#ee4d2d] font-bold text-xs uppercase tracking-wider"
              >
                <MessageCircle size={14} />
                Como chegar? Chamar no Whats
              </a>
            )}
          </div>
        </div>
      </main>

      {/* Cart Drawer */}
      <AnimatePresence>
        {isCartOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCartOpen(false)}
              className="fixed inset-0 bg-black/50 z-[100]"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="fixed bottom-0 left-0 right-0 bg-white z-[101] rounded-t-2xl max-h-[80vh] flex flex-col shadow-2xl"
            >
              <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                <h2 className="font-bold text-lg">Meu Carrinho ({cartCount})</h2>
                <button onClick={() => setIsCartOpen(false)} className="p-1">
                  <X size={24} className="text-gray-400" />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
                {cart.length === 0 ? (
                  <div className="text-center py-10 text-gray-400">
                    Seu carrinho está vazio
                  </div>
                ) : isCheckingOut ? (
                  <div className="flex flex-col gap-4 py-4">
                    <h3 className="font-bold text-gray-700 uppercase text-xs tracking-widest">Dados do Pedido</h3>
                    
                    <div className="flex flex-col gap-4">
                      {/* Delivery Type Selection */}
                      <div className="flex flex-col gap-2">
                        <label className="text-[10px] font-black text-gray-400 uppercase">Como deseja receber?</label>
                        <div className="grid grid-cols-3 gap-2">
                          {(['ENTREGA', 'RETIRADA', 'CONSUMIR NO LOCAL'] as DeliveryType[]).map((type) => (
                            <button
                              key={type}
                              onClick={() => setDeliveryType(type)}
                              className={`py-2 px-1 rounded-lg text-[10px] font-bold border-2 transition-all ${
                                deliveryType === type 
                                  ? 'border-[#ee4d2d] bg-[#ee4d2d]/5 text-[#ee4d2d]' 
                                  : 'border-gray-100 text-gray-400'
                              }`}
                            >
                              {type}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-col gap-3">
                        <div className="flex flex-col gap-1">
                          <label className="text-[10px] font-black text-gray-400 uppercase">Seu Nome</label>
                          <input 
                            type="text" 
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                            placeholder="Ex: João Silva"
                            className="w-full border-b-2 border-gray-100 py-2 outline-none focus:border-[#ee4d2d] transition-colors font-medium"
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-[10px] font-black text-gray-400 uppercase">WhatsApp</label>
                          <input 
                            type="tel" 
                            value={customerPhone}
                            onChange={(e) => setCustomerPhone(e.target.value)}
                            placeholder="Ex: 11999999999"
                            className="w-full border-b-2 border-gray-100 py-2 outline-none focus:border-[#ee4d2d] transition-colors font-medium"
                          />
                        </div>

                        {deliveryType === 'ENTREGA' && (
                          <div className="flex flex-col gap-1 animate-in slide-in-from-top-2 duration-200">
                            <label className="text-[10px] font-black text-gray-400 uppercase">Endereço de Entrega</label>
                            <textarea 
                              value={deliveryAddress}
                              onChange={(e) => setDeliveryAddress(e.target.value)}
                              placeholder="Rua, número, bairro, complemento..."
                              rows={2}
                              className="w-full border-2 border-gray-100 rounded-xl p-3 outline-none focus:border-[#ee4d2d] transition-colors font-medium text-sm"
                            />
                          </div>
                        )}

                        {deliveryType === 'RETIRADA' && (
                          <div className="bg-gray-50 p-3 rounded-xl border border-gray-100 animate-in slide-in-from-top-2 duration-200">
                            <label className="text-[10px] font-black text-gray-400 uppercase block mb-1">Endereço para Retirada</label>
                            <p className="text-xs text-gray-600 font-medium">
                              {settings.address || 'Endereço não configurado. Por favor, consulte via WhatsApp.'}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    <button 
                      onClick={() => setIsCheckingOut(false)}
                      className="text-[#ee4d2d] text-xs font-bold uppercase mt-2 text-center"
                    >
                      Voltar para o carrinho
                    </button>
                  </div>
                ) : (
                  cart.map(item => (
                    <div key={item.product.id} className="flex gap-3 items-center">
                      <img
                        src={item.product.image || `https://picsum.photos/seed/${item.product.name}/100/100`}
                        alt={item.product.name}
                        className="w-16 h-16 rounded-md object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <div className="flex-1">
                        <h4 className="text-sm font-medium text-gray-800">{item.product.name}</h4>
                        <p className="text-[#ee4d2d] font-bold">R$ {item.product.price.toFixed(2)}</p>
                      </div>
                      <div className="flex items-center gap-3 bg-gray-100 rounded-full px-3 py-1">
                        <button 
                          onClick={() => {
                            if (item.quantity > 1) {
                              setCart(prev => prev.map(i => i.product.id === item.product.id ? { ...i, quantity: i.quantity - 1 } : i));
                            } else {
                              removeFromCart(item.product.id);
                            }
                          }}
                          className="text-[#ee4d2d] font-bold"
                        >
                          -
                        </button>
                        <span className="text-sm font-bold">{item.quantity}</span>
                        <button 
                          onClick={() => addToCart(item.product)}
                          className="text-[#ee4d2d] font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="p-4 border-t border-gray-100 bg-gray-50">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-gray-600">Total</span>
                  <span className="text-xl font-black text-[#ee4d2d]">R$ {cartTotal.toFixed(2)}</span>
                </div>
                {isCheckingOut ? (
                  <button
                    disabled={cart.length === 0 || !customerName || !customerPhone || (deliveryType === 'ENTREGA' && !deliveryAddress)}
                    onClick={handleCheckout}
                    className="w-full bg-[#ee4d2d] text-white py-4 rounded-sm font-bold uppercase tracking-wider disabled:bg-gray-300 shadow-lg shadow-[#ee4d2d]/20"
                  >
                    Confirmar e Enviar WhatsApp
                  </button>
                ) : (
                  <button
                    disabled={cart.length === 0}
                    onClick={() => setIsCheckingOut(true)}
                    className="w-full bg-[#ee4d2d] text-white py-4 rounded-sm font-bold uppercase tracking-wider disabled:bg-gray-300 shadow-lg shadow-[#ee4d2d]/20"
                  >
                    Próximo Passo
                  </button>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Floating Cart Button (Mobile) */}
      {cartCount > 0 && !isCartOpen && (
        <motion.button
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          onClick={() => setIsCartOpen(true)}
          className="fixed bottom-6 right-6 bg-[#ee4d2d] text-white p-4 rounded-full shadow-2xl z-40 flex items-center gap-2"
        >
          <ShoppingCart size={24} />
          <span className="font-bold">R$ {cartTotal.toFixed(2)}</span>
        </motion.button>
      )}
    </div>
  );
};

const X = ({ size, className }: { size: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <line x1="18" y1="6" x2="6" y2="18"></line>
    <line x1="6" y1="6" x2="18" y2="18"></line>
  </svg>
);

const Plus = ({ size, className }: { size: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <line x1="12" y1="5" x2="12" y2="19"></line>
    <line x1="5" y1="12" x2="19" y2="12"></line>
  </svg>
);
