import { useState, useEffect } from 'react';
import { Product, MachineConfig, Sale, Expense } from '../types';
import { 
  collection, 
  onSnapshot, 
  addDoc, 
  setDoc, 
  doc, 
  updateDoc, 
  deleteDoc, 
  query, 
  orderBy,
  getDocFromServer,
  writeBatch,
  increment
} from 'firebase/firestore';
import { db, auth } from '../lib/firebase';

const COLLECTION_PRODUCTS = 'products';
const COLLECTION_MACHINES = 'machines';
const COLLECTION_SALES = 'sales';
const COLLECTION_EXPENSES = 'expenses';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function sanitizeData(data: any) {
  const sanitized = { ...data };
  Object.keys(sanitized).forEach(key => {
    if (sanitized[key] === undefined) {
      delete sanitized[key];
    }
  });
  return sanitized;
}

export function useData() {
  const [products, setProducts] = useState<Product[]>([]);
  const [machines, setMachines] = useState<MachineConfig[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);

  // Test connection
  useEffect(() => {
    async function testConnection() {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if(error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration.");
        }
      }
    }
    testConnection();
  }, []);

  useEffect(() => {
    let unsubProducts: () => void;
    let unsubMachines: () => void;
    let unsubSales: () => void;
    let unsubExpenses: () => void;
    let timer: NodeJS.Timeout;

    const unsubscribeAuth = auth.onAuthStateChanged((user) => {
      // Cleanup previous listeners if any
      if (unsubProducts) unsubProducts();
      if (unsubMachines) unsubMachines();
      if (unsubSales) unsubSales();
      if (unsubExpenses) unsubExpenses();
      if (timer) clearTimeout(timer);

      if (!user) {
        setProducts([]);
        setMachines([]);
        setSales([]);
        setExpenses([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      
      // Safety timeout to prevent infinite loading
      timer = setTimeout(() => {
        setLoading(false);
      }, 8000);

      let productsLoaded = false;
      let machinesLoaded = false;
      let salesLoaded = false;
      let expensesLoaded = false;

      const checkLoading = () => {
        if (productsLoaded && machinesLoaded && salesLoaded && expensesLoaded) {
          setLoading(false);
          if (timer) clearTimeout(timer);
        }
      };

      unsubProducts = onSnapshot(collection(db, COLLECTION_PRODUCTS), 
        (snapshot) => {
          const data = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Product));
          setProducts(data);
          productsLoaded = true;
          checkLoading();
        },
        (error) => {
          console.error('Products sync error:', error);
          productsLoaded = true;
          checkLoading();
        }
      );

      unsubMachines = onSnapshot(collection(db, COLLECTION_MACHINES), 
        (snapshot) => {
          const data = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as MachineConfig));
          setMachines(data);
          machinesLoaded = true;
          checkLoading();
        },
        (error) => {
          console.error('Machines sync error:', error);
          machinesLoaded = true;
          checkLoading();
        }
      );

      unsubSales = onSnapshot(query(collection(db, COLLECTION_SALES), orderBy('date', 'desc')), 
        (snapshot) => {
          const data = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Sale));
          setSales(data);
          salesLoaded = true;
          checkLoading();
        },
        (error) => {
          console.error('Sales sync error:', error);
          salesLoaded = true;
          checkLoading();
        }
      );

      unsubExpenses = onSnapshot(query(collection(db, COLLECTION_EXPENSES), orderBy('date', 'desc')), 
        (snapshot) => {
          const data = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Expense));
          setExpenses(data);
          expensesLoaded = true;
          checkLoading();
        },
        (error) => {
          console.error('Expenses sync error:', error);
          expensesLoaded = true;
          checkLoading();
        }
      );
    });

    return () => {
      unsubscribeAuth();
      if (unsubProducts) unsubProducts();
      if (unsubMachines) unsubMachines();
      if (unsubSales) unsubSales();
      if (unsubExpenses) unsubExpenses();
      if (timer) clearTimeout(timer);
    };
  }, []);

  const addSale = async (sale: Sale) => {
    const batch = writeBatch(db);
    
    try {
      // 1. Add Sale
      const saleRef = doc(collection(db, COLLECTION_SALES), sale.id);
      batch.set(saleRef, sanitizeData(sale));

      // 2. Update stock for each item atomically
      for (const item of sale.items) {
        if (item.productId && item.productId !== 'manual') {
          const productRef = doc(db, COLLECTION_PRODUCTS, item.productId);
          batch.update(productRef, { 
            stock: increment(-item.quantity) 
          });
        }
      }

      await batch.commit();
      localStorage.removeItem('gihcake_cart');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'sales/batch');
    }
  };

  const updateProduct = async (product: Product) => {
    try {
      await setDoc(doc(db, COLLECTION_PRODUCTS, product.id), sanitizeData(product));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `${COLLECTION_PRODUCTS}/${product.id}`);
    }
  };

  const deleteProduct = async (id: string) => {
    try {
      await deleteDoc(doc(db, COLLECTION_PRODUCTS, id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${COLLECTION_PRODUCTS}/${id}`);
    }
  };

  const updateMachines = async (newMachines: MachineConfig[]) => {
    // This is a bit inefficient but works for a small list
    // In a real app we'd add/edit/delete individually
    try {
      for (const m of newMachines) {
        await setDoc(doc(db, COLLECTION_MACHINES, m.id), sanitizeData(m));
      }
    } catch (error) {
       handleFirestoreError(error, OperationType.WRITE, COLLECTION_MACHINES);
    }
  };

  const deleteMachine = async (id: string) => {
    try {
      await deleteDoc(doc(db, COLLECTION_MACHINES, id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${COLLECTION_MACHINES}/${id}`);
    }
  };

  const addExpense = async (expense: Expense) => {
    try {
      await setDoc(doc(db, COLLECTION_EXPENSES, expense.id), sanitizeData(expense));
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `${COLLECTION_EXPENSES}/${expense.id}`);
    }
  };

  const deleteExpense = async (id: string) => {
    try {
      await deleteDoc(doc(db, COLLECTION_EXPENSES, id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${COLLECTION_EXPENSES}/${id}`);
    }
  };

  return {
    products, 
    updateProduct,
    deleteProduct,
    machines, 
    updateMachines,
    deleteMachine,
    sales, 
    addSale,
    expenses,
    addExpense,
    deleteExpense,
    loading
  };
}
