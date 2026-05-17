export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  costPrice: number;
  stock: number;
  minStock: number;
  image?: string;
}

export interface MachineConfig {
  id: string;
  name: string;
  debitFee: number; // percentage
  creditFee: number; // percentage
  creditInstallmentFee?: number; // percentage
}

export interface SaleItem {
  productId: string;
  name: string;
  quantity: number;
  price: number;
}

export type PaymentMethod = 'cash' | 'debit' | 'credit';

export interface Sale {
  id: string;
  date: string;
  items: SaleItem[];
  total: number;
  paymentMethod: PaymentMethod;
  machineId?: string;
  netTotal: number;
}

export interface Expense {
  id: string;
  description: string;
  amount: number;
  date: string;
  category?: string;
}
