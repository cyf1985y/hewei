-- 雞排攤 POS — 初始 schema
-- 依 docs/chicken-pos-handoff.md 第 4 節
-- 執行方式:Supabase Dashboard → SQL Editor 貼上執行,或 supabase db push

-- ============================================================
-- 店家(多店就緒)
-- ============================================================
create table stores (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

-- ============================================================
-- 品項
-- ============================================================
create table menu_items (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id),
  name text not null,                        -- 例:雞排
  price int not null,                        -- 台幣整數,無小數
  is_sold_out boolean not null default false, -- 售完標記
  is_active boolean not null default true,    -- 下架(軟刪除)
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index menu_items_store_idx on menu_items(store_id);

-- ============================================================
-- 客製選項群組(例:辣度、切法)
-- ============================================================
create table option_groups (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id),
  name text not null,                        -- 例:辣度
  sort_order int not null default 0
);
create index option_groups_store_idx on option_groups(store_id);

-- ============================================================
-- 客製選項(例:不辣/小辣/大辣;加價選項如加大 +10)
-- ============================================================
create table options (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references option_groups(id) on delete cascade,
  name text not null,                        -- 例:小辣
  price_delta int not null default 0,        -- 加大 +10
  sort_order int not null default 0
);
create index options_group_idx on options(group_id);

-- ============================================================
-- 品項可用哪些選項群組
-- ============================================================
create table menu_item_option_groups (
  menu_item_id uuid not null references menu_items(id) on delete cascade,
  option_group_id uuid not null references option_groups(id) on delete cascade,
  primary key (menu_item_id, option_group_id)
);

-- ============================================================
-- 訂單
-- ============================================================
create table orders (
  id uuid primary key,                       -- 由裝置端產生(離線建單 + 補送冪等)
  store_id uuid not null references stores(id),
  order_number int not null,                 -- 當日流水號,印在收據上供叫號
  status text not null default 'pending'
    check (status in ('pending', 'done', 'voided')),
  total int not null,
  note text,                                 -- 整單自由備註
  device_id text,                            -- 來源裝置(多裝置點單)
  created_at timestamptz not null default now(),
  done_at timestamptz,
  voided_at timestamptz,
  void_reason text
);
create index orders_store_created_idx on orders(store_id, created_at);

-- ============================================================
-- 訂單明細
-- ============================================================
create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  menu_item_id uuid references menu_items(id),
  item_name text not null,                   -- 快照,防止菜單改名影響歷史
  unit_price int not null,                   -- 快照
  qty int not null,
  selected_options jsonb not null default '[]'::jsonb,
    -- [{"group":"辣度","option":"小辣","delta":0}, ...]
  note text                                  -- 單品自由備註
);
create index order_items_order_idx on order_items(order_id);

-- ============================================================
-- 當日流水號計數器(每店每日一列,upsert 原子遞增)
-- ============================================================
create table daily_counters (
  store_id uuid not null references stores(id),
  day date not null,
  last_number int not null default 0,
  primary key (store_id, day)
);

-- 取下一個當日流水號(以台灣時區為「當日」)
create or replace function next_order_number(p_store_id uuid)
returns int
language sql
as $$
  insert into daily_counters (store_id, day, last_number)
  values (p_store_id, (now() at time zone 'Asia/Taipei')::date, 1)
  on conflict (store_id, day)
  do update set last_number = daily_counters.last_number + 1
  returning last_number;
$$;

-- ============================================================
-- 建單 RPC:一次交易寫入訂單 + 明細,由 server 配發正式流水號
-- 冪等:同一 order id 重送(離線佇列補送重試)直接回傳既有單號,不重複建單
-- 回傳:server 配發的 order_number
-- ============================================================
create or replace function create_order(
  p_id uuid,
  p_store_id uuid,
  p_total int,
  p_note text,
  p_device_id text,
  p_created_at timestamptz,
  p_items jsonb
)
returns int
language plpgsql
as $$
declare
  v_existing int;
  v_number int;
  v_item jsonb;
begin
  select order_number into v_existing from orders where id = p_id;
  if found then
    return v_existing;
  end if;

  v_number := next_order_number(p_store_id);

  insert into orders (id, store_id, order_number, status, total, note, device_id, created_at)
  values (p_id, p_store_id, v_number, 'pending', p_total, p_note, p_device_id, p_created_at);

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    insert into order_items (order_id, menu_item_id, item_name, unit_price, qty, selected_options, note)
    values (
      p_id,
      nullif(v_item->>'menu_item_id', '')::uuid,
      v_item->>'item_name',
      (v_item->>'unit_price')::int,
      (v_item->>'qty')::int,
      coalesce(v_item->'selected_options', '[]'::jsonb),
      v_item->>'note'
    );
  end loop;

  return v_number;
end;
$$;

-- ============================================================
-- RLS:每張表啟用,先做最簡單的 authenticated 全通過(單店 MVP)
-- 多店/分權限時再收緊
-- ============================================================
alter table stores enable row level security;
alter table menu_items enable row level security;
alter table option_groups enable row level security;
alter table options enable row level security;
alter table menu_item_option_groups enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table daily_counters enable row level security;

create policy "authenticated all" on stores for all to authenticated using (true) with check (true);
create policy "authenticated all" on menu_items for all to authenticated using (true) with check (true);
create policy "authenticated all" on option_groups for all to authenticated using (true) with check (true);
create policy "authenticated all" on options for all to authenticated using (true) with check (true);
create policy "authenticated all" on menu_item_option_groups for all to authenticated using (true) with check (true);
create policy "authenticated all" on orders for all to authenticated using (true) with check (true);
create policy "authenticated all" on order_items for all to authenticated using (true) with check (true);
create policy "authenticated all" on daily_counters for all to authenticated using (true) with check (true);

-- ============================================================
-- Realtime:orders 表開啟變更廣播(KDS 訂閱用)
-- ============================================================
alter publication supabase_realtime add table orders;
