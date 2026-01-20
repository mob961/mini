import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

const API_BASE_URL = 'https://mini.restorank.ai'; // Your RestoRank server

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync('deviceToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface AuthResponse {
  success: boolean;
  deviceToken: string;
  deviceId: string;
  restaurant: {
    id: string;
    name: string;
    slug: string;
  };
  settings: {
    restaurantName: string;
    primaryColor: string;
    kitchenPrinter: string;
    frontPrinter: string;
  };
}

export interface Category {
  id: string;
  name: string;
  order: number;
}

export interface MenuItem {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  price: string;
  image: string;
  available: boolean;
}

export interface MenuResponse {
  categories: Category[];
  items: MenuItem[];
  settings: {
    restaurantName: string;
    primaryColor: string;
    backgroundColor: string;
    pointsRedeemRate: number;
    kitchenPrinter: string;
    frontPrinter: string;
  } | null;
}

export interface OrderItem {
  id: string;
  name: string;
  price: string;
  quantity: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  items: OrderItem[];
  total: string;
  status: string;
  paymentMethod: string;
  memberId: string | null;
  pointsRedeemed: number;
  discountAmount: string;
  createdAt: string;
}

export interface PrintJob {
  id: string;
  orderId: string | null;
  type: 'kot' | 'receipt' | 'drawer';
  printerIp: string;
  printerPort: number;
  restaurantName: string;
  items: OrderItem[];
  total: string;
  orderNumber: string;
  branding: string | null;
  status: string;
  createdAt: string;
}

export interface Member {
  id: string;
  name: string;
  phone: string;
  points: number;
}

export const bridgeApi = {
  auth: async (restaurantId: string, pin: string, deviceName: string): Promise<AuthResponse> => {
    const response = await api.post('/api/bridge/auth', { restaurantId, pin, deviceName });
    return response.data;
  },

  getMenu: async (): Promise<MenuResponse> => {
    const response = await api.get('/api/bridge/menu');
    return response.data;
  },

  createOrder: async (data: {
    items: OrderItem[];
    paymentMethod: string;
    memberId?: string;
    pointsRedeemed?: number;
  }): Promise<Order> => {
    const response = await api.post('/api/bridge/orders', data);
    return response.data;
  },

  getOrders: async (): Promise<Order[]> => {
    const response = await api.get('/api/bridge/orders');
    return response.data;
  },

  getPrintJobs: async (): Promise<PrintJob[]> => {
    const response = await api.get('/api/bridge/print-jobs');
    return response.data;
  },

  completePrintJob: async (jobId: string, success: boolean, error?: string): Promise<void> => {
    await api.post(`/api/bridge/print-jobs/${jobId}/complete`, { success, error });
  },

  searchMember: async (phone: string): Promise<Member | null> => {
    const response = await api.get(`/api/bridge/members/search?phone=${encodeURIComponent(phone)}`);
    return response.data;
  },
};

export default api;
