import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { Category, MenuItem, Order, Member, PrintJob } from './api';

interface CartItem extends MenuItem {
  quantity: number;
}

interface PrinterConfig {
  ip: string;
  port: number;
}

interface AppState {
  isAuthenticated: boolean;
  deviceToken: string | null;
  restaurant: {
    id: string;
    name: string;
    slug: string;
  } | null;
  settings: {
    restaurantName: string;
    primaryColor: string;
    kitchenPrinter: string;
    frontPrinter: string;
    pointsRedeemRate: number;
  } | null;
  localPrinterConfig: {
    kitchen: PrinterConfig | null;
    front: PrinterConfig | null;
  } | null;
  categories: Category[];
  items: MenuItem[];
  cart: CartItem[];
  orders: Order[];
  pendingPrintJobs: PrintJob[];
  selectedMember: Member | null;
  pointsToRedeem: number;

  setAuthenticated: (token: string, restaurant: any, settings: any) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<boolean>;
  setMenu: (categories: Category[], items: MenuItem[], settings: any) => void;
  addToCart: (item: MenuItem) => void;
  removeFromCart: (itemId: string) => void;
  updateCartQuantity: (itemId: string, quantity: number) => void;
  clearCart: () => void;
  setOrders: (orders: Order[]) => void;
  setPrintJobs: (jobs: PrintJob[]) => void;
  removePrintJob: (jobId: string) => void;
  setSelectedMember: (member: Member | null) => void;
  setPointsToRedeem: (points: number) => void;
  getCartTotal: () => number;
  getDiscountAmount: () => number;
  setPrinterConfig: (type: 'kitchen' | 'front', config: PrinterConfig) => Promise<void>;
  loadPrinterConfig: () => Promise<void>;
}

export const useStore = create<AppState>((set, get) => ({
  isAuthenticated: false,
  deviceToken: null,
  restaurant: null,
  settings: null,
  localPrinterConfig: null,
  categories: [],
  items: [],
  cart: [],
  orders: [],
  pendingPrintJobs: [],
  selectedMember: null,
  pointsToRedeem: 0,

  setAuthenticated: async (token, restaurant, settings) => {
    await SecureStore.setItemAsync('deviceToken', token);
    await SecureStore.setItemAsync('restaurant', JSON.stringify(restaurant));
    set({ 
      isAuthenticated: true, 
      deviceToken: token, 
      restaurant,
      settings: {
        ...settings,
        pointsRedeemRate: settings.pointsRedeemRate || 50,
      }
    });
  },

  logout: async () => {
    await SecureStore.deleteItemAsync('deviceToken');
    await SecureStore.deleteItemAsync('restaurant');
    set({ 
      isAuthenticated: false, 
      deviceToken: null, 
      restaurant: null,
      settings: null,
      categories: [],
      items: [],
      cart: [],
      orders: [],
      pendingPrintJobs: [],
      selectedMember: null,
      pointsToRedeem: 0,
    });
  },

  checkAuth: async () => {
    const token = await SecureStore.getItemAsync('deviceToken');
    const restaurantStr = await SecureStore.getItemAsync('restaurant');
    if (token && restaurantStr) {
      const restaurant = JSON.parse(restaurantStr);
      set({ isAuthenticated: true, deviceToken: token, restaurant });
      return true;
    }
    return false;
  },

  setMenu: (categories, items, settings) => {
    set({ 
      categories, 
      items,
      settings: settings ? {
        ...settings,
        pointsRedeemRate: settings.pointsRedeemRate || 50,
      } : null,
    });
  },

  addToCart: (item) => {
    const cart = get().cart;
    const existing = cart.find(c => c.id === item.id);
    if (existing) {
      set({
        cart: cart.map(c => 
          c.id === item.id ? { ...c, quantity: c.quantity + 1 } : c
        ),
      });
    } else {
      set({ cart: [...cart, { ...item, quantity: 1 }] });
    }
  },

  removeFromCart: (itemId) => {
    set({ cart: get().cart.filter(c => c.id !== itemId) });
  },

  updateCartQuantity: (itemId, quantity) => {
    if (quantity <= 0) {
      set({ cart: get().cart.filter(c => c.id !== itemId) });
    } else {
      set({
        cart: get().cart.map(c => 
          c.id === itemId ? { ...c, quantity } : c
        ),
      });
    }
  },

  clearCart: () => {
    set({ cart: [], selectedMember: null, pointsToRedeem: 0 });
  },

  setOrders: (orders) => set({ orders }),

  setPrintJobs: (jobs) => set({ pendingPrintJobs: jobs }),

  removePrintJob: (jobId) => {
    set({ pendingPrintJobs: get().pendingPrintJobs.filter(j => j.id !== jobId) });
  },

  setSelectedMember: (member) => {
    set({ selectedMember: member, pointsToRedeem: 0 });
  },

  setPointsToRedeem: (points) => set({ pointsToRedeem: points }),

  getCartTotal: () => {
    return get().cart.reduce((sum, item) => 
      sum + parseFloat(item.price) * item.quantity, 0
    );
  },

  getDiscountAmount: () => {
    const { pointsToRedeem, settings } = get();
    if (!pointsToRedeem || !settings) return 0;
    return pointsToRedeem / settings.pointsRedeemRate;
  },

  setPrinterConfig: async (type, config) => {
    const current = get().localPrinterConfig || { kitchen: null, front: null };
    const updated = {
      ...current,
      [type]: config,
    };
    await SecureStore.setItemAsync('printerConfig', JSON.stringify(updated));
    set({ localPrinterConfig: updated });
  },

  loadPrinterConfig: async () => {
    try {
      const stored = await SecureStore.getItemAsync('printerConfig');
      if (stored) {
        const config = JSON.parse(stored);
        set({ localPrinterConfig: config });
      }
    } catch (error) {
      console.log('Failed to load printer config:', error);
    }
  },
}));
