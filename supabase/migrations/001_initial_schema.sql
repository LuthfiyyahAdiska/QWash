-- ============================================================================
-- QWash — Multi-Tenant UMKM Laundry Management Schema & RLS
-- Jalankan seluruh script ini di Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. TABEL STORES (TENANT UMKM LAUNDRY)
create table if not exists public.stores (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  address text not null default '',
  phone text not null default '',
  receipt_footer text not null default 'Terima kasih telah mencuci di tempat kami! Komplain maksimal 1x24 jam disertai struk.',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. TABEL PROFILES (TERHUBUNG KE AUTH.USERS)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  store_id uuid references public.stores(id) on delete cascade,
  full_name text not null,
  email text not null,
  role text not null check (role in ('super_admin', 'store_admin', 'staff')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. TABEL SERVICES (MASTER LAYANAN PER TOKO)
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  name text not null,
  unit text not null default 'kg' check (unit in ('kg', 'pcs', 'pasang', 'meter')),
  price integer not null check (price >= 0),
  estimated_days integer not null default 2 check (estimated_days >= 0),
  process_type text not null default 'wash_iron' check (process_type in ('wash_iron', 'wash_fold', 'wash_only', 'iron_only')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 4. TABEL ORDERS (PESANAN LAUNDRY)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  tracking_code text not null unique,
  customer_name text not null,
  customer_phone text not null,
  status text not null default 'received' check (status in ('received', 'washing', 'ironing', 'folding', 'ready', 'completed')),
  workflow_steps text[] not null default array['received', 'washing', 'ironing', 'ready', 'completed']::text[],
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'paid')),
  payment_method text check (payment_method in ('cash', 'qris')),
  paid_at timestamptz,
  total_amount integer not null default 0 check (total_amount >= 0),
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. TABEL ORDER_ITEMS (DETAIL ITEM PESANAN - SNAPSHOT NAMA & HARGA)
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  service_id uuid references public.services(id) on delete set null,
  service_name text not null,
  unit text not null,
  unit_price integer not null check (unit_price >= 0),
  quantity numeric(10,2) not null check (quantity > 0),
  subtotal integer not null check (subtotal >= 0)
);

-- 6. TABEL ORDER_STATUS_LOGS (TIMELINE PERUBAHAN STATUS)
create table if not exists public.order_status_logs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null check (status in ('received', 'washing', 'ironing', 'folding', 'ready', 'completed')),
  changed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- INDEXES UNTUK PERFORMA QUERY & LAPORAN BULANAN
create index if not exists idx_profiles_store_id on public.profiles(store_id);
create index if not exists idx_services_store_id on public.services(store_id);
create index if not exists idx_orders_store_created on public.orders(store_id, created_at desc);
create index if not exists idx_orders_store_status on public.orders(store_id, status);
create index if not exists idx_orders_tracking_code on public.orders(upper(tracking_code));
create index if not exists idx_order_items_order_id on public.order_items(order_id);
create index if not exists idx_order_logs_order_id on public.order_status_logs(order_id, created_at asc);

-- TRIGGER AUTO-UPDATE updated_at PADA ORDERS
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at
before update on public.orders
for each row
execute function public.set_updated_at();

-- ============================================================================
-- HELPER FUNCTIONS UNTUK RLS (SECURITY DEFINER AGAR BEBAS REKURSI)
-- ============================================================================
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() and is_active = true limit 1;
$$;

create or replace function public.current_user_store_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select p.store_id
  from public.profiles p
  join public.stores s on s.id = p.store_id
  where p.id = auth.uid()
    and p.is_active = true
    and s.is_active = true
  limit 1;
$$;

-- ============================================================================
-- AKTIFKAN ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.stores enable row level security;
alter table public.profiles enable row level security;
alter table public.services enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_logs enable row level security;

-- POLICIES: STORES
drop policy if exists "stores_select_policy" on public.stores;
create policy "stores_select_policy" on public.stores
for select to authenticated
using (
  public.current_user_role() = 'super_admin'
  or id = public.current_user_store_id()
);

drop policy if exists "stores_update_policy" on public.stores;
create policy "stores_update_policy" on public.stores
for update to authenticated
using (
  public.current_user_role() = 'super_admin'
  or (public.current_user_role() = 'store_admin' and id = public.current_user_store_id())
)
with check (
  public.current_user_role() = 'super_admin'
  or (public.current_user_role() = 'store_admin' and id = public.current_user_store_id())
);

drop policy if exists "stores_insert_policy" on public.stores;
create policy "stores_insert_policy" on public.stores
for insert to authenticated
with check (public.current_user_role() = 'super_admin');

-- POLICIES: PROFILES
drop policy if exists "profiles_select_policy" on public.profiles;
create policy "profiles_select_policy" on public.profiles
for select to authenticated
using (
  id = auth.uid()
  or public.current_user_role() = 'super_admin'
  or (store_id is not null and store_id = public.current_user_store_id())
);

drop policy if exists "profiles_update_policy" on public.profiles;
create policy "profiles_update_policy" on public.profiles
for update to authenticated
using (
  public.current_user_role() = 'super_admin'
  or (
    public.current_user_role() = 'store_admin'
    and store_id = public.current_user_store_id()
    and role = 'staff'
  )
)
with check (
  public.current_user_role() = 'super_admin'
  or (
    public.current_user_role() = 'store_admin'
    and store_id = public.current_user_store_id()
    and role = 'staff'
  )
);

-- POLICIES: SERVICES
drop policy if exists "services_select_policy" on public.services;
create policy "services_select_policy" on public.services
for select to authenticated
using (store_id = public.current_user_store_id());

drop policy if exists "services_manage_policy" on public.services;
create policy "services_manage_policy" on public.services
for all to authenticated
using (
  public.current_user_role() = 'store_admin'
  and store_id = public.current_user_store_id()
)
with check (
  public.current_user_role() = 'store_admin'
  and store_id = public.current_user_store_id()
);

-- POLICIES: ORDERS
drop policy if exists "orders_select_policy" on public.orders;
create policy "orders_select_policy" on public.orders
for select to authenticated
using (
  public.current_user_role() = 'super_admin'
  or store_id = public.current_user_store_id()
);

drop policy if exists "orders_insert_policy" on public.orders;
create policy "orders_insert_policy" on public.orders
for insert to authenticated
with check (
  public.current_user_role() in ('store_admin', 'staff')
  and store_id = public.current_user_store_id()
);

drop policy if exists "orders_update_policy" on public.orders;
create policy "orders_update_policy" on public.orders
for update to authenticated
using (
  public.current_user_role() in ('store_admin', 'staff')
  and store_id = public.current_user_store_id()
)
with check (
  public.current_user_role() in ('store_admin', 'staff')
  and store_id = public.current_user_store_id()
);

-- POLICIES: ORDER_ITEMS
drop policy if exists "order_items_select_policy" on public.order_items;
create policy "order_items_select_policy" on public.order_items
for select to authenticated
using (
  exists (
    select 1 from public.orders o
    where o.id = order_items.order_id
      and (public.current_user_role() = 'super_admin' or o.store_id = public.current_user_store_id())
  )
);

drop policy if exists "order_items_insert_policy" on public.order_items;
create policy "order_items_insert_policy" on public.order_items
for insert to authenticated
with check (
  exists (
    select 1 from public.orders o
    where o.id = order_items.order_id
      and public.current_user_role() in ('store_admin', 'staff')
      and o.store_id = public.current_user_store_id()
  )
);

-- POLICIES: ORDER_STATUS_LOGS
drop policy if exists "order_logs_select_policy" on public.order_status_logs;
create policy "order_logs_select_policy" on public.order_status_logs
for select to authenticated
using (
  exists (
    select 1 from public.orders o
    where o.id = order_status_logs.order_id
      and (public.current_user_role() = 'super_admin' or o.store_id = public.current_user_store_id())
  )
);

drop policy if exists "order_logs_insert_policy" on public.order_status_logs;
create policy "order_logs_insert_policy" on public.order_status_logs
for insert to authenticated
with check (
  exists (
    select 1 from public.orders o
    where o.id = order_status_logs.order_id
      and public.current_user_role() in ('store_admin', 'staff')
      and o.store_id = public.current_user_store_id()
  )
);

-- ============================================================================
-- PUBLIC TRACKING RPC (TANPA LOGIN, PRIVACY-SAFE SAAT PESANAN SELESAI)
-- ============================================================================
create or replace function public.get_order_tracking(p_tracking_code text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_order record;
  v_items jsonb;
  v_logs jsonb;
begin
  if p_tracking_code is null or length(trim(p_tracking_code)) = 0 then
    return jsonb_build_object('found', false);
  end if;

  select
    o.id,
    o.tracking_code,
    o.customer_name,
    o.status,
    o.workflow_steps,
    o.payment_status,
    o.payment_method,
    o.total_amount,
    o.notes,
    o.created_at,
    o.updated_at,
    s.name as store_name,
    s.address as store_address,
    s.phone as store_phone
  into v_order
  from public.orders o
  join public.stores s on s.id = o.store_id
  where upper(o.tracking_code) = upper(trim(p_tracking_code))
  limit 1;

  if not found then
    return jsonb_build_object('found', false);
  end if;

  -- PRIVASI: Jika status sudah 'completed' (Selesai), sembunyikan detail barang, nama, dan harga!
  if v_order.status = 'completed' then
    return jsonb_build_object(
      'found', true,
      'completed', true,
      'tracking_code', v_order.tracking_code,
      'store_name', v_order.store_name
    );
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'service_name', oi.service_name,
        'unit', oi.unit,
        'unit_price', oi.unit_price,
        'quantity', oi.quantity,
        'subtotal', oi.subtotal
      )
    ),
    '[]'::jsonb
  )
  into v_items
  from public.order_items oi
  where oi.order_id = v_order.id;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'status', osl.status,
        'created_at', osl.created_at
      )
      order by osl.created_at asc
    ),
    '[]'::jsonb
  )
  into v_logs
  from public.order_status_logs osl
  where osl.order_id = v_order.id;

  return jsonb_build_object(
    'found', true,
    'completed', false,
    'tracking_code', v_order.tracking_code,
    'store_name', v_order.store_name,
    'store_address', v_order.store_address,
    'store_phone', v_order.store_phone,
    'customer_name', v_order.customer_name,
    'status', v_order.status,
    'workflow_steps', to_jsonb(v_order.workflow_steps),
    'payment_status', v_order.payment_status,
    'payment_method', v_order.payment_method,
    'total_amount', v_order.total_amount,
    'notes', v_order.notes,
    'created_at', v_order.created_at,
    'updated_at', v_order.updated_at,
    'items', v_items,
    'status_logs', v_logs
  );
end;
$$;

grant execute on function public.get_order_tracking(text) to anon, authenticated;
