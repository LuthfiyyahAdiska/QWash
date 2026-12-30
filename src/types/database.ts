export type UserRole = "super_admin" | "store_admin" | "staff";
export type ServiceUnit = "kg" | "pcs" | "pasang" | "meter";
export type ServiceProcessType =
  | "wash_iron"
  | "wash_fold"
  | "wash_only"
  | "iron_only";
export type OrderStatus =
  | "received"
  | "washing"
  | "ironing"
  | "folding"
  | "ready"
  | "completed";
export type PaymentStatus = "unpaid" | "paid";
export type PaymentMethod = "cash" | "qris";

export interface Store {
  id: string;
  name: string;
  slug: string;
  address: string;
  phone: string;
  receipt_footer: string;
  is_active: boolean;
  created_at: string;
}

export interface Profile {
  id: string;
  store_id: string | null;
  full_name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export interface Service {
  id: string;
  store_id: string;
  name: string;
  unit: ServiceUnit;
  price: number;
  estimated_days: number;
  process_type?: ServiceProcessType;
  is_active: boolean;
  created_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  service_id: string | null;
  service_name: string;
  unit: string;
  unit_price: number;
  quantity: number;
  subtotal: number;
}

export interface OrderStatusLog {
  id: string;
  order_id: string;
  status: OrderStatus;
  changed_by: string | null;
  created_at: string;
}

export interface Order {
  id: string;
  store_id: string;
  tracking_code: string;
  customer_name: string;
  customer_phone: string;
  status: OrderStatus;
  workflow_steps?: OrderStatus[];
  payment_status: PaymentStatus;
  payment_method: PaymentMethod | null;
  paid_at: string | null;
  total_amount: number;
  notes: string | null;
  created_by: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  order_items?: OrderItem[];
  order_status_logs?: OrderStatusLog[];
}

export interface PublicTrackingResponse {
  found: boolean;
  completed?: boolean;
  tracking_code?: string;
  store_name?: string;
  store_address?: string;
  store_phone?: string;
  customer_name?: string;
  status?: OrderStatus;
  workflow_steps?: OrderStatus[];
  payment_status?: PaymentStatus;
  payment_method?: PaymentMethod | null;
  total_amount?: number;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
  items?: Array<{
    service_name: string;
    unit: string;
    unit_price: number;
    quantity: number;
    subtotal: number;
  }>;
  status_logs?: Array<{
    status: OrderStatus;
    created_at: string;
  }>;
}
