import React, { useState } from 'react';
import { X, ShoppingBag, MessageCircle, Clock, CheckCircle2, Package, Truck, AlertCircle, Save } from 'lucide-react';
import { Order, StoreSettings } from '../types';
import { db } from '../firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface OrderManagerProps {
  isOpen: boolean;
  onClose: () => void;
  orders: Order[];
  settings: StoreSettings;
}

export const OrderManager: React.FC<OrderManagerProps> = ({ isOpen, onClose, orders, settings }) => {
  const [selectedStatuses, setSelectedStatuses] = useState<Record<string, Order['status']>>({});

  if (!isOpen) return null;

  const sortedOrders = [...orders].sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const statuses: Order['status'][] = [
    'PENDENTE',
    'ACEITO',
    'EM PREPARO',
    'PRONTO',
    'SAIU PARA ENTREGA',
    'ENTREGUE',
    'CANCELADO'
  ];

  const updateStatus = async (order: Order, newStatus: Order['status']) => {
    try {
      await updateDoc(doc(db, 'orders', order.id), { status: newStatus });
      
      // Send WhatsApp notification
      if (settings.whatsapp) {
        let statusMessage = '';
        switch (newStatus) {
          case 'ACEITO':
            statusMessage = '✅ Seu pedido foi ACEITO e já está sendo processado!';
            break;
          case 'EM PREPARO':
            statusMessage = '👨‍🍳 Seu pedido está EM PREPARO!';
            break;
          case 'PRONTO':
            statusMessage = '📦 Seu pedido está PRONTO para retirada ou entrega!';
            break;
          case 'SAIU PARA ENTREGA':
            statusMessage = '🛵 Seu pedido SAIU PARA ENTREGA! Fique atento.';
            break;
          case 'ENTREGUE':
            statusMessage = '🏁 Seu pedido foi ENTREGUE. Obrigado pela preferência!';
            break;
          case 'CANCELADO':
            statusMessage = '❌ Infelizmente seu pedido foi CANCELADO. Entre em contato para mais detalhes.';
            break;
        }

        if (statusMessage) {
          const message = `*Atualização de Pedido - ${settings.name}*%0A%0A${statusMessage}%0A%0A_Acompanhe pelo nosso App_`;
          // We don't have customer phone in the order yet, but we can add it or use a generic link
          // For now, let's assume we might have it or just open the chat
          const phone = order.customerPhone || settings.whatsapp;
          window.open(`https://wa.me/${phone}?text=${message}`, '_blank');
        }
      }
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  const getStatusColor = (status: Order['status']) => {
    switch (status) {
      case 'PENDENTE': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'ACEITO': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'EM PREPARO': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'PRONTO': return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'SAIU PARA ENTREGA': return 'bg-indigo-100 text-indigo-800 border-indigo-200';
      case 'ENTREGUE': return 'bg-green-100 text-green-800 border-green-200';
      case 'CANCELADO': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusIcon = (status: Order['status']) => {
    switch (status) {
      case 'PENDENTE': return <Clock size={14} />;
      case 'ACEITO': return <CheckCircle2 size={14} />;
      case 'EM PREPARO': return <AlertCircle size={14} />;
      case 'PRONTO': return <Package size={14} />;
      case 'SAIU PARA ENTREGA': return <Truck size={14} />;
      case 'ENTREGUE': return <CheckCircle2 size={14} />;
      case 'CANCELADO': return <X size={14} />;
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-4xl bg-[#f8f9fa] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-white border-b border-gray-100 p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-blue-500 p-2 rounded-lg text-white">
              <ShoppingBag size={24} />
            </div>
            <div>
              <h2 className="text-xl font-black text-gray-800 uppercase tracking-tight">Gestão de Pedidos</h2>
              <p className="text-xs text-gray-400 font-bold uppercase tracking-widest">Acompanhe e atualize o status dos pedidos</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400">
            <X size={24} />
          </button>
        </div>

        {/* Orders List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {sortedOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-gray-400">
              <ShoppingBag size={48} className="mb-4 opacity-20" />
              <p className="font-bold uppercase tracking-widest text-sm">Nenhum pedido recebido ainda</p>
            </div>
          ) : (
            sortedOrders.map((order) => (
              <div key={order.id} className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-50">
                  <div className="flex items-center gap-4">
                    <div className="flex flex-col">
                      <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Pedido #{order.id.slice(-4)}</span>
                      <span className="font-bold text-gray-700">{format(parseISO(order.createdAt), "dd 'de' MMMM, HH:mm", { locale: ptBR })}</span>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                          order.deliveryType === 'ENTREGA' ? 'bg-orange-100 text-orange-700' :
                          order.deliveryType === 'RETIRADA' ? 'bg-blue-100 text-blue-700' :
                          'bg-green-100 text-green-700'
                        }`}>
                          {order.deliveryType}
                        </span>
                        {order.customerName && (
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black text-[#0091EA] uppercase tracking-tight">{order.customerName}</span>
                            {order.customerPhone && (
                              <a 
                                href={`https://wa.me/${order.customerPhone}`} 
                                target="_blank" 
                                rel="noreferrer"
                                className="text-green-500 hover:text-green-600 transition-colors"
                                title="Conversar no WhatsApp"
                              >
                                <MessageCircle size={14} />
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                      {order.deliveryType === 'ENTREGA' && order.deliveryAddress && (
                        <div className="mt-2 flex items-start gap-2 bg-orange-50 p-2 rounded-lg border border-orange-100">
                          <Truck size={14} className="text-orange-500 mt-0.5 shrink-0" />
                          <p className="text-[10px] text-orange-800 font-medium leading-tight">
                            {order.deliveryAddress}
                          </p>
                        </div>
                      )}
                    </div>
                    <div className={`px-3 py-1 rounded-full border text-[10px] font-black uppercase flex items-center gap-1.5 ${getStatusColor(order.status)}`}>
                      {getStatusIcon(order.status)}
                      {order.status}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block">Total</span>
                      <span className="text-lg font-black text-green-600">R$ {order.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-gray-50/50">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Items */}
                    <div>
                      <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Itens do Pedido</h4>
                      <div className="space-y-2">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="flex justify-between text-sm">
                            <span className="text-gray-600 font-medium">
                              <span className="font-black text-gray-400 mr-2">{item.quantity}x</span>
                              {item.name}
                            </span>
                            <span className="font-bold text-gray-700">R$ {(item.price * item.quantity).toFixed(2)}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Actions */}
                    <div>
                      <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Atualizar Status & Notificar</h4>
                      <div className="flex flex-col gap-3">
                        <div className="flex items-center gap-2">
                          <select 
                            value={selectedStatuses[order.id] || order.status}
                            onChange={(e) => setSelectedStatuses(prev => ({ ...prev, [order.id]: e.target.value as Order['status'] }))}
                            className="flex-1 bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs font-bold text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            {statuses.map((status) => (
                              <option key={status} value={status}>{status}</option>
                            ))}
                          </select>
                          <button 
                            onClick={() => updateStatus(order, selectedStatuses[order.id] || order.status)}
                            className="bg-[#0091EA] text-white p-2 rounded-lg hover:bg-[#007bbd] transition-colors shadow-sm"
                            title="Salvar Alteração"
                          >
                            <Save size={18} />
                          </button>
                        </div>
                        <p className="text-[10px] text-gray-400 font-medium">
                          Ao salvar, o cliente será notificado via WhatsApp.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
