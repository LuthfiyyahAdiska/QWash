-- ============================================================================
-- QWash — Migration 002: Dynamic Service Workflow per Order
-- Jalankan script ini di Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 1. Tambahkan kolom process_type pada tabel services
alter table public.services
  add column if not exists process_type text not null default 'wash_iron';

alter table public.services
  drop constraint if exists services_process_type_check;

alter table public.services
  add constraint services_process_type_check
  check (process_type in ('wash_iron', 'wash_fold', 'wash_only', 'iron_only'));

-- Backfill otomatis layanan yang sudah ada berdasarkan namanya
update public.services
set process_type = case
  when lower(name) like '%setrika%' and lower(name) not like '%cuci%' then 'iron_only'
  when lower(name) like '%lipat%' then 'wash_fold'
  when lower(name) like '%cuci saja%' or (lower(name) like '%cuci kering%' and lower(name) not like '%setrika%' and lower(name) not like '%lipat%') then 'wash_only'
  else 'wash_iron'
end;

-- Tambah layanan "Cuci Saja" otomatis pada toko yang belum memilikinya
insert into public.services (store_id, name, unit, price, estimated_days, process_type, is_active)
select s.id, 'Cuci Saja', 'kg', 4000, 1, 'wash_only', true
from public.stores s
where not exists (
  select 1 from public.services sv
  where sv.store_id = s.id and lower(sv.name) = 'cuci saja'
);

-- 2. Perluas constraint status pada orders & order_status_logs agar mendukung 'folding' (Dilipat)
alter table public.orders
  drop constraint if exists orders_status_check;

alter table public.orders
  add constraint orders_status_check
  check (status in ('received', 'washing', 'ironing', 'folding', 'ready', 'completed'));

alter table public.order_status_logs
  drop constraint if exists order_status_logs_status_check;

alter table public.order_status_logs
  add constraint order_status_logs_status_check
  check (status in ('received', 'washing', 'ironing', 'folding', 'ready', 'completed'));

-- 3. Tambahkan kolom workflow_steps pada orders
alter table public.orders
  add column if not exists workflow_steps text[] not null
  default array['received', 'washing', 'ironing', 'ready', 'completed']::text[];

-- Backfill workflow_steps pada pesanan yang sudah ada sesuai item layanannya
do $$
declare
  rec record;
  has_wash boolean;
  has_iron boolean;
  has_fold boolean;
  steps text[];
begin
  for rec in select id, status from public.orders loop
    select
      bool_or(coalesce(sv.process_type,
        case
          when lower(oi.service_name) like '%setrika%' and lower(oi.service_name) not like '%cuci%' then 'iron_only'
          when lower(oi.service_name) like '%lipat%' then 'wash_fold'
          when lower(oi.service_name) like '%cuci saja%' then 'wash_only'
          else 'wash_iron'
        end
      ) in ('wash_iron', 'wash_fold', 'wash_only')),
      bool_or(coalesce(sv.process_type,
        case
          when lower(oi.service_name) like '%setrika%' and lower(oi.service_name) not like '%cuci%' then 'iron_only'
          when lower(oi.service_name) like '%lipat%' then 'wash_fold'
          when lower(oi.service_name) like '%cuci saja%' then 'wash_only'
          else 'wash_iron'
        end
      ) in ('wash_iron', 'iron_only')),
      bool_or(coalesce(sv.process_type,
        case
          when lower(oi.service_name) like '%setrika%' and lower(oi.service_name) not like '%cuci%' then 'iron_only'
          when lower(oi.service_name) like '%lipat%' then 'wash_fold'
          when lower(oi.service_name) like '%cuci saja%' then 'wash_only'
          else 'wash_iron'
        end
      ) = 'wash_fold')
    into has_wash, has_iron, has_fold
    from public.order_items oi
    left join public.services sv on sv.id = oi.service_id
    where oi.order_id = rec.id;

    steps := array['received']::text[];
    if coalesce(has_wash, true) then
      steps := array_append(steps, 'washing');
    end if;
    if coalesce(has_iron, false) then
      steps := array_append(steps, 'ironing');
    end if;
    if coalesce(has_fold, false) then
      steps := array_append(steps, 'folding');
    end if;
    steps := array_append(steps, 'ready');
    steps := array_append(steps, 'completed');

    update public.orders
    set
      workflow_steps = steps,
      status = case
        when rec.status = 'ironing' and not coalesce(has_iron, false) and coalesce(has_fold, false) then 'folding'
        when rec.status = 'ironing' and not coalesce(has_iron, false) and not coalesce(has_fold, false) then 'ready'
        else rec.status
      end
    where id = rec.id;

    if rec.status = 'ironing' and not coalesce(has_iron, false) and coalesce(has_fold, false) then
      update public.order_status_logs
      set status = 'folding'
      where order_id = rec.id and status = 'ironing';
    end if;
  end loop;
end;
$$;

-- 4. Perbarui RPC get_order_tracking agar mengembalikan workflow_steps pesanan tersebut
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
