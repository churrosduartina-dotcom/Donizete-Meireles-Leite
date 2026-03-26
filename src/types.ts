export interface Account {
  id: string;
  name: string;
  balance: number;
}

export interface Transaction {
  id: string;
  date: string;
  description: string;
  accountId: string;
  amount: number;
  type: 'income' | 'expense';
  category: string;
  notes?: string;
}

export interface Category {
  id: string;
  name: string;
  type: 'income' | 'expense' | 'both';
}

export interface Product {
  id: string;
  name: string;
  price: number;
  category?: string;
  image?: string;
}

export type UserRole = 'VIEWER' | 'ADDER' | 'EDITOR' | 'ADMIN';

export type DeliveryType = 'ENTREGA' | 'RETIRADA' | 'CONSUMIR NO LOCAL';

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  displayName?: string;
}

export type FilterType = 'Todos' | 'Diariamente' | 'Semanal' | 'Mensalmente' | 'Anual';

export interface StoreSettings {
  id: string;
  name: string;
  whatsapp: string;
  pix: string;
  address: string;
  logo?: string;
}

export interface Order {
  id: string;
  customerName: string;
  customerPhone: string;
  items: {
    id: string;
    name: string;
    price: number;
    quantity: number;
  }[];
  total: number;
  deliveryType: DeliveryType;
  deliveryAddress?: string;
  status: 'PENDENTE' | 'ACEITO' | 'EM PREPARO' | 'PRONTO' | 'SAIU PARA ENTREGA' | 'ENTREGUE' | 'CANCELADO';
  createdAt: any;
}
