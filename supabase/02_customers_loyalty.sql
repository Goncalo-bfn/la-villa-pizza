-- ============================================================================
-- La Villa Pizza — 02: contas de clientes, fidelidade e cupons
-- Execute DEPOIS de 01_catalog.sql.
--
-- Modelo de segurança:
--   * Clientes NÃO usam Supabase Auth (login é WhatsApp + senha).
--   * Senhas são guardadas com crypt()/bcrypt (pgcrypto), nunca em texto puro.
--   * O acesso do cliente às próprias informações passa por RPCs SECURITY DEFINER
--     com token de sessão (tabela customer_sessions).
--   * O painel /admin valida o PIN salvo em settings.admin_pin em cada RPC.
--   * Cupom é validado pelo TELEFONE do pedido, não pela conta do cliente.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Helpers
-- ----------------------------------------------------------------------------

-- Normaliza WhatsApp para dígitos (remove +55 quando presente).
create or replace function public.normalize_phone(p text)
returns text
language sql
immutable
as $$
  with d as (
    select regexp_replace(coalesce(p, ''), '\D', '', 'g') as value
  )
  select case
    when length(value) in (12, 13) and left(value, 2) = '55' then substr(value, 3)
    else value
  end
  from d;
$$;

-- Telefone da loja que recebe role = 'admin' (lido de settings).
create or replace function public.store_admin_phone()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select public.normalize_phone(whatsapp_number)
  from public.settings
  where id = 'default';
$$;

-- Papel do cliente: somente o telefone da loja é administrador.
create or replace function public.role_for_phone(p_phone text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when coalesce(public.store_admin_phone(), '') <> ''
      and public.normalize_phone(p_phone) = public.store_admin_phone()
    then 'admin'
    else 'customer'
  end;
$$;

-- Valida o PIN do painel /admin. Chamado por todas as RPCs de administração.
create or replace function public.admin_require_pin(p_pin text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pin text;
begin
  select admin_pin into v_pin from public.settings where id = 'default';
  if coalesce(v_pin, '') = '' then
    raise exception 'Nenhum PIN de administrador foi configurado.';
  end if;
  if coalesce(p_pin, '') <> v_pin then
    raise exception 'PIN de administrador inválido.';
  end if;
end;
$$;

-- ----------------------------------------------------------------------------
-- Tabelas
-- ----------------------------------------------------------------------------

-- 1. Clientes
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  whatsapp text not null unique,
  password_hash text not null,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

-- Migração para instalações que já tinham a tabela customers.
alter table public.customers
  add column if not exists role text not null default 'customer';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'customers_role_check'
      and conrelid = 'public.customers'::regclass
  ) then
    alter table public.customers
      add constraint customers_role_check check (role in ('customer', 'admin'));
  end if;
end;
$$;

-- 2. Sessões de clientes (token opaco retornado no login/cadastro)
create table if not exists public.customer_sessions (
  token uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 days'
);

-- 3. Cupons (phone = '' significa cupom geral)
create table if not exists public.customer_coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  phone text not null default '',
  discount_type text not null check (discount_type in ('value', 'percent')),
  discount_value numeric(10, 2) not null check (discount_value > 0),
  expires_at date,
  max_uses integer not null default 0 check (max_uses >= 0),
  used_count integer not null default 0 check (used_count >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 4. Pedidos de clientes
create table if not exists public.customer_orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  order_code text not null,
  customer_name text not null default '',
  phone text not null default '',
  items jsonb not null default '[]'::jsonb,
  subtotal numeric(10, 2) not null default 0 check (subtotal >= 0),
  delivery_fee numeric(10, 2) not null default 0 check (delivery_fee >= 0),
  discount numeric(10, 2) not null default 0 check (discount >= 0),
  total numeric(10, 2) not null default 0 check (total >= 0),
  delivery_type text not null default 'Entrega',
  address text not null default '',
  payment_method text not null default '',
  note text not null default '',
  coupon_code text not null default '',
  status text not null default 'pending' check (status in ('pending', 'paid', 'canceled')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

-- 5. Extrato de pontos de fidelidade
create table if not exists public.loyalty_points (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  order_id uuid references public.customer_orders(id) on delete set null,
  points integer not null,
  reason text not null default 'Pedido pago',
  created_at timestamptz not null default now()
);

create index if not exists idx_customers_whatsapp on public.customers(whatsapp);
create index if not exists idx_customer_sessions_customer on public.customer_sessions(customer_id);
create index if not exists idx_customer_orders_customer on public.customer_orders(customer_id, created_at desc);
create index if not exists idx_customer_coupons_code on public.customer_coupons(upper(code));
create index if not exists idx_loyalty_points_customer on public.loyalty_points(customer_id, created_at desc);
create unique index if not exists idx_loyalty_points_order_unique
  on public.loyalty_points(order_id) where order_id is not null;

-- ----------------------------------------------------------------------------
-- RPCs de cliente
-- ----------------------------------------------------------------------------

create or replace function public.customer_register(p_name text, p_whatsapp text, p_password text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_phone text := public.normalize_phone(p_whatsapp);
  v_name text := trim(coalesce(p_name, ''));
  v_role text := public.role_for_phone(v_phone);
  v_id uuid;
  v_token uuid;
begin
  if length(v_name) < 2 then
    raise exception 'Informe seu nome.';
  end if;
  if length(v_phone) < 10 then
    raise exception 'Informe um WhatsApp válido com DDD.';
  end if;
  if length(coalesce(p_password, '')) < 6 then
    raise exception 'A senha deve ter pelo menos 6 caracteres.';
  end if;
  if exists (select 1 from public.customers where whatsapp = v_phone) then
    raise exception 'Este WhatsApp já está cadastrado. Faça login.';
  end if;

  insert into public.customers (name, whatsapp, password_hash, role)
  values (v_name, v_phone, crypt(p_password, gen_salt('bf')), v_role)
  returning id into v_id;

  insert into public.customer_sessions (customer_id)
  values (v_id)
  returning token into v_token;

  return jsonb_build_object(
    'token', v_token,
    'customer', jsonb_build_object('id', v_id, 'name', v_name, 'whatsapp', v_phone, 'role', v_role)
  );
end;
$$;

create or replace function public.customer_login(p_whatsapp text, p_password text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_customer public.customers%rowtype;
  v_token uuid;
  v_role text;
begin
  select * into v_customer
  from public.customers
  where whatsapp = public.normalize_phone(p_whatsapp);

  if not found or v_customer.password_hash <> crypt(coalesce(p_password, ''), v_customer.password_hash) then
    raise exception 'WhatsApp ou senha inválidos.';
  end if;

  v_role := public.role_for_phone(v_customer.whatsapp);
  if v_customer.role is distinct from v_role then
    update public.customers set role = v_role where id = v_customer.id;
  end if;

  insert into public.customer_sessions (customer_id)
  values (v_customer.id)
  returning token into v_token;

  return jsonb_build_object(
    'token', v_token,
    'customer', jsonb_build_object('id', v_customer.id, 'name', v_customer.name, 'whatsapp', v_customer.whatsapp, 'role', v_role)
  );
end;
$$;

create or replace function public.customer_logout(p_token uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.customer_sessions where token = p_token;
end;
$$;

-- Helper interno: resolve o cliente a partir do token de sessão.
create or replace function public.customer_id_from_token(p_token uuid)
returns uuid
language sql
security definer
set search_path = public
as $$
  select customer_id
  from public.customer_sessions
  where token = p_token
    and expires_at > now();
$$;

create or replace function public.customer_data(p_token uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_customer public.customers%rowtype;
  v_customer_id uuid := public.customer_id_from_token(p_token);
  v_balance integer;
  v_role text;
begin
  if v_customer_id is null then
    raise exception 'Sessão expirada. Entre novamente.';
  end if;

  select * into v_customer from public.customers where id = v_customer_id;
  v_role := public.role_for_phone(v_customer.whatsapp);
  if v_customer.role is distinct from v_role then
    update public.customers set role = v_role where id = v_customer.id;
  end if;

  select coalesce(sum(points), 0)::integer into v_balance
  from public.loyalty_points
  where customer_id = v_customer_id;

  return jsonb_build_object(
    'customer', jsonb_build_object(
      'id', v_customer.id,
      'name', v_customer.name,
      'whatsapp', v_customer.whatsapp,
      'role', v_role
    ),
    'points_balance', v_balance,
    'orders', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', o.id,
        'orderCode', o.order_code,
        'customerId', o.customer_id,
        'customerName', o.customer_name,
        'phone', o.phone,
        'items', o.items,
        'subtotal', o.subtotal,
        'deliveryFee', o.delivery_fee,
        'discount', o.discount,
        'total', o.total,
        'deliveryType', o.delivery_type,
        'address', o.address,
        'paymentMethod', o.payment_method,
        'note', o.note,
        'couponCode', o.coupon_code,
        'status', o.status,
        'createdAt', o.created_at,
        'paidAt', o.paid_at
      ) order by o.created_at desc)
      from public.customer_orders o
      where o.customer_id = v_customer_id
    ), '[]'::jsonb),
    'points', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', l.id,
        'points', l.points,
        'reason', l.reason,
        'createdAt', l.created_at
      ) order by l.created_at desc)
      from public.loyalty_points l
      where l.customer_id = v_customer_id
    ), '[]'::jsonb),
    'coupons', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id,
        'code', c.code,
        'phone', c.phone,
        'discountType', c.discount_type,
        'discountValue', c.discount_value,
        'expiresAt', c.expires_at,
        'maxUses', c.max_uses,
        'usedCount', c.used_count,
        'active', c.active,
        'createdAt', c.created_at
      ) order by c.created_at desc)
      from public.customer_coupons c
      where c.phone = '' or c.phone = v_customer.whatsapp
    ), '[]'::jsonb)
  );
end;
$$;

create or replace function public.customer_validate_coupon(p_code text, p_phone text, p_subtotal numeric)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_coupon public.customer_coupons%rowtype;
  v_discount numeric;
begin
  select * into v_coupon
  from public.customer_coupons
  where upper(code) = upper(trim(coalesce(p_code, '')));

  if not found then
    raise exception 'Cupom não encontrado.';
  end if;
  if not v_coupon.active then
    raise exception 'Este cupom está inativo.';
  end if;
  if v_coupon.expires_at is not null and v_coupon.expires_at < current_date then
    raise exception 'Este cupom expirou.';
  end if;
  if v_coupon.max_uses > 0 and v_coupon.used_count >= v_coupon.max_uses then
    raise exception 'Este cupom atingiu o limite de usos.';
  end if;
  if v_coupon.phone <> '' and v_coupon.phone <> public.normalize_phone(p_phone) then
    raise exception 'Este cupom está vinculado a outro WhatsApp.';
  end if;
  if coalesce(p_subtotal, 0) <= 0 then
    raise exception 'Pedido sem valor para aplicar o cupom.';
  end if;

  if v_coupon.discount_type = 'percent' then
    v_discount := p_subtotal * v_coupon.discount_value / 100;
  else
    v_discount := v_coupon.discount_value;
  end if;
  v_discount := least(greatest(v_discount, 0), p_subtotal);

  return jsonb_build_object(
    'code', v_coupon.code,
    'discountType', v_coupon.discount_type,
    'discountValue', v_coupon.discount_value,
    'discount', round(v_discount, 2)
  );
end;
$$;

create or replace function public.customer_place_order(p_token uuid, p_order jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_customer_id uuid := public.customer_id_from_token(p_token);
  v_customer public.customers%rowtype;
  v_coupon public.customer_coupons%rowtype;
  v_phone text;
  v_subtotal numeric;
  v_fee numeric;
  v_discount numeric := 0;
  v_total numeric;
  v_coupon_code text := '';
  v_order_code text;
  v_order_id uuid;
begin
  if v_customer_id is null then
    raise exception 'Sessão expirada. Entre novamente.';
  end if;

  select * into v_customer from public.customers where id = v_customer_id;
  v_phone := public.normalize_phone(coalesce(p_order->>'phone', v_customer.whatsapp));
  v_subtotal := coalesce((p_order->>'subtotal')::numeric, 0);
  v_fee := coalesce((p_order->>'deliveryFee')::numeric, 0);

  if v_subtotal <= 0 then
    raise exception 'Pedido sem itens.';
  end if;

  if coalesce(p_order->>'couponCode', '') <> '' then
    select * into v_coupon
    from public.customer_coupons
    where upper(code) = upper(trim(p_order->>'couponCode'))
    for update;

    if not found then
      raise exception 'Cupom não encontrado.';
    end if;
    if not v_coupon.active then
      raise exception 'Este cupom está inativo.';
    end if;
    if v_coupon.expires_at is not null and v_coupon.expires_at < current_date then
      raise exception 'Este cupom expirou.';
    end if;
    if v_coupon.max_uses > 0 and v_coupon.used_count >= v_coupon.max_uses then
      raise exception 'Este cupom atingiu o limite de usos.';
    end if;
    if v_coupon.phone <> '' and v_coupon.phone <> v_phone then
      raise exception 'Este cupom está vinculado a outro WhatsApp.';
    end if;

    if v_coupon.discount_type = 'percent' then
      v_discount := v_subtotal * v_coupon.discount_value / 100;
    else
      v_discount := v_coupon.discount_value;
    end if;
    v_discount := least(greatest(v_discount, 0), v_subtotal);
    v_coupon_code := v_coupon.code;

    update public.customer_coupons
    set used_count = used_count + 1
    where id = v_coupon.id;
  end if;

  v_total := greatest(0, round(v_subtotal + v_fee - v_discount, 2));
  v_order_code := 'PED-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

  insert into public.customer_orders (
    customer_id, order_code, customer_name, phone, items, subtotal, delivery_fee,
    discount, total, delivery_type, address, payment_method, note, coupon_code, status
  ) values (
    v_customer_id,
    v_order_code,
    v_customer.name,
    v_phone,
    coalesce(p_order->'items', '[]'::jsonb),
    v_subtotal,
    v_fee,
    v_discount,
    v_total,
    coalesce(p_order->>'deliveryType', 'Entrega'),
    coalesce(p_order->>'address', ''),
    coalesce(p_order->>'paymentMethod', ''),
    coalesce(p_order->>'note', ''),
    v_coupon_code,
    'pending'
  )
  returning id into v_order_id;

  return jsonb_build_object(
    'id', v_order_id,
    'orderCode', v_order_code,
    'customerId', v_customer_id,
    'customerName', v_customer.name,
    'phone', v_phone,
    'items', coalesce(p_order->'items', '[]'::jsonb),
    'subtotal', v_subtotal,
    'deliveryFee', v_fee,
    'discount', v_discount,
    'total', v_total,
    'deliveryType', coalesce(p_order->>'deliveryType', 'Entrega'),
    'address', coalesce(p_order->>'address', ''),
    'paymentMethod', coalesce(p_order->>'paymentMethod', ''),
    'note', coalesce(p_order->>'note', ''),
    'couponCode', v_coupon_code,
    'status', 'pending',
    'createdAt', now(),
    'paidAt', null
  );
end;
$$;

-- ----------------------------------------------------------------------------
-- RPCs de administração (validadas pelo PIN salvo em settings.admin_pin)
-- ----------------------------------------------------------------------------

create or replace function public.admin_list_orders(p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_orders jsonb;
begin
  perform public.admin_require_pin(p_pin);

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', o.id,
    'orderCode', o.order_code,
    'customerId', o.customer_id,
    'customerName', o.customer_name,
    'phone', o.phone,
    'items', o.items,
    'subtotal', o.subtotal,
    'deliveryFee', o.delivery_fee,
    'discount', o.discount,
    'total', o.total,
    'deliveryType', o.delivery_type,
    'address', o.address,
    'paymentMethod', o.payment_method,
    'note', o.note,
    'couponCode', o.coupon_code,
    'status', o.status,
    'createdAt', o.created_at,
    'paidAt', o.paid_at
  ) order by o.created_at desc), '[]'::jsonb)
  into v_orders
  from (
    select * from public.customer_orders
    order by created_at desc
    limit 300
  ) o;

  return v_orders;
end;
$$;

create or replace function public.admin_list_coupons(p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_coupons jsonb;
begin
  perform public.admin_require_pin(p_pin);

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id,
    'code', c.code,
    'phone', c.phone,
    'discountType', c.discount_type,
    'discountValue', c.discount_value,
    'expiresAt', c.expires_at,
    'maxUses', c.max_uses,
    'usedCount', c.used_count,
    'active', c.active,
    'createdAt', c.created_at
  ) order by c.created_at desc), '[]'::jsonb)
  into v_coupons
  from public.customer_coupons c;

  return v_coupons;
end;
$$;

create or replace function public.admin_create_coupon(p_pin text, p_coupon jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := upper(trim(coalesce(p_coupon->>'code', '')));
  v_phone text := public.normalize_phone(coalesce(p_coupon->>'phone', ''));
  v_type text := coalesce(p_coupon->>'discountType', 'percent');
  v_value numeric := coalesce((p_coupon->>'discountValue')::numeric, 0);
  v_expires date := nullif(p_coupon->>'expiresAt', '')::date;
  v_max_uses integer := coalesce((p_coupon->>'maxUses')::integer, 0);
  v_coupon public.customer_coupons%rowtype;
begin
  perform public.admin_require_pin(p_pin);

  if length(v_code) < 2 then
    raise exception 'Informe um código de cupom válido.';
  end if;
  if v_type not in ('value', 'percent') then
    raise exception 'Tipo de desconto inválido.';
  end if;
  if v_value <= 0 then
    raise exception 'O desconto deve ser maior que zero.';
  end if;
  if v_type = 'percent' and v_value > 100 then
    raise exception 'O desconto percentual não pode passar de 100%.';
  end if;
  if exists (select 1 from public.customer_coupons where upper(code) = v_code) then
    raise exception 'Já existe um cupom com este código.';
  end if;

  insert into public.customer_coupons (
    code, phone, discount_type, discount_value, expires_at, max_uses, active
  ) values (
    v_code, v_phone, v_type, v_value, v_expires, greatest(v_max_uses, 0), true
  )
  returning * into v_coupon;

  return jsonb_build_object(
    'id', v_coupon.id,
    'code', v_coupon.code,
    'phone', v_coupon.phone,
    'discountType', v_coupon.discount_type,
    'discountValue', v_coupon.discount_value,
    'expiresAt', v_coupon.expires_at,
    'maxUses', v_coupon.max_uses,
    'usedCount', v_coupon.used_count,
    'active', v_coupon.active,
    'createdAt', v_coupon.created_at
  );
end;
$$;

create or replace function public.admin_toggle_coupon(p_pin text, p_id uuid, p_active boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.admin_require_pin(p_pin);
  update public.customer_coupons set active = coalesce(p_active, false) where id = p_id;
  if not found then
    raise exception 'Cupom não encontrado.';
  end if;
end;
$$;

create or replace function public.admin_delete_coupon(p_pin text, p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.admin_require_pin(p_pin);
  delete from public.customer_coupons where id = p_id;
end;
$$;

create or replace function public.admin_mark_order_paid(p_pin text, p_order_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.customer_orders%rowtype;
  v_points integer;
begin
  perform public.admin_require_pin(p_pin);

  select * into v_order
  from public.customer_orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'Pedido não encontrado.';
  end if;
  if v_order.status = 'paid' then
    return jsonb_build_object('points', 0, 'alreadyPaid', true);
  end if;
  if v_order.status = 'canceled' then
    raise exception 'Pedido cancelado não pode ser pago.';
  end if;

  update public.customer_orders
  set status = 'paid', paid_at = now()
  where id = v_order.id;

  v_points := greatest(0, floor(v_order.total)::integer);

  if v_points > 0 and not exists (
    select 1 from public.loyalty_points where order_id = v_order.id
  ) then
    insert into public.loyalty_points (customer_id, order_id, points, reason)
    values (v_order.customer_id, v_order.id, v_points, 'Pedido ' || v_order.order_code || ' pago');
  end if;

  return jsonb_build_object('points', v_points, 'alreadyPaid', false);
end;
$$;

create or replace function public.admin_cancel_order(p_pin text, p_order_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.customer_orders%rowtype;
begin
  perform public.admin_require_pin(p_pin);

  select * into v_order from public.customer_orders where id = p_order_id for update;
  if not found then
    raise exception 'Pedido não encontrado.';
  end if;
  if v_order.status = 'paid' then
    raise exception 'Pedido já pago não pode ser cancelado.';
  end if;

  update public.customer_orders
  set status = 'canceled'
  where id = v_order.id;

  return jsonb_build_object('status', 'canceled');
end;
$$;

-- ----------------------------------------------------------------------------
-- Row Level Security
-- ----------------------------------------------------------------------------

alter table public.customers enable row level security;
alter table public.customer_sessions enable row level security;
alter table public.customer_coupons enable row level security;
alter table public.customer_orders enable row level security;
alter table public.loyalty_points enable row level security;

-- Sem policies para anon: o acesso acontece somente via RPCs SECURITY DEFINER.

-- ----------------------------------------------------------------------------
-- Permissões das funções
-- ----------------------------------------------------------------------------

grant execute on function public.customer_register(text, text, text) to anon, authenticated;
grant execute on function public.customer_login(text, text) to anon, authenticated;
grant execute on function public.customer_logout(uuid) to anon, authenticated;
grant execute on function public.customer_data(uuid) to anon, authenticated;
grant execute on function public.customer_validate_coupon(text, text, numeric) to anon, authenticated;
grant execute on function public.customer_place_order(uuid, jsonb) to anon, authenticated;

grant execute on function public.admin_list_orders(text) to anon, authenticated;
grant execute on function public.admin_list_coupons(text) to anon, authenticated;
grant execute on function public.admin_create_coupon(text, jsonb) to anon, authenticated;
grant execute on function public.admin_toggle_coupon(text, uuid, boolean) to anon, authenticated;
grant execute on function public.admin_delete_coupon(text, uuid) to anon, authenticated;
grant execute on function public.admin_mark_order_paid(text, uuid) to anon, authenticated;
grant execute on function public.admin_cancel_order(text, uuid) to anon, authenticated;

-- Helpers internos não precisam ser expostos via API.
revoke execute on function public.customer_id_from_token(uuid) from public;
revoke execute on function public.admin_require_pin(text) from public;
revoke execute on function public.store_admin_phone() from public;
revoke execute on function public.role_for_phone(text) from public;

-- Limpeza opcional de sessões expiradas (manual ou via cron).
create or replace function public.cleanup_customer_sessions()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.customer_sessions where expires_at <= now();
$$;

revoke execute on function public.cleanup_customer_sessions() from public;

-- ----------------------------------------------------------------------------
-- Promoção inicial: a conta da loja existente vira administradora.
-- ----------------------------------------------------------------------------

update public.customers c
set role = 'admin'
where coalesce(public.store_admin_phone(), '') <> ''
  and public.normalize_phone(c.whatsapp) = public.store_admin_phone()
  and c.role is distinct from 'admin';

notify pgrst, 'reload schema';
