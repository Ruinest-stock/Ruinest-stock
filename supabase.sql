-- Skema RUINEST yang cocok dengan app.js.
-- Project ini sudah dibuat memakai tabel products dan sales.
create extension if not exists pgcrypto;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  model text not null,
  color text not null,
  size text not null,
  stock integer not null default 0 check (stock >= 0),
  created_at timestamptz not null default now(),
  unique (model, color, size)
);

create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete restrict,
  owner_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  platform text not null check (platform in ('Shopee', 'TikTok Seller')),
  quantity integer not null check (quantity > 0),
  sold_at timestamptz not null default now()
);

alter table public.products enable row level security;
alter table public.sales enable row level security;

drop policy if exists "Owner manages products" on public.products;
create policy "Owner manages products"
on public.products for all to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));

drop policy if exists "Owner reads sales" on public.sales;
create policy "Owner reads sales"
on public.sales for select to authenticated
using (owner_id = (select auth.uid()));

create or replace function public.record_sale(
  p_product_id uuid,
  p_platform text,
  p_quantity integer
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sale_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Silakan login terlebih dahulu';
  end if;

  if p_quantity is null or p_quantity <= 0 then
    raise exception 'Jumlah penjualan harus lebih dari nol';
  end if;

  if p_platform is null or p_platform not in ('Shopee', 'TikTok Seller') then
    raise exception 'Platform tidak valid';
  end if;

  update public.products
  set stock = stock - p_quantity
  where id = p_product_id
    and owner_id = auth.uid()
    and stock >= p_quantity;

  if not found then
    raise exception 'Produk tidak ditemukan atau stok tidak mencukupi';
  end if;

  insert into public.sales (product_id, owner_id, platform, quantity)
  values (p_product_id, auth.uid(), p_platform, p_quantity)
  returning id into v_sale_id;

  return v_sale_id;
end;
$$;

revoke all on function public.record_sale(uuid, text, integer) from public, anon;
grant execute on function public.record_sale(uuid, text, integer) to authenticated;
grant select, insert, update on public.products to authenticated;
grant select on public.sales to authenticated;
