begin;

-- A nesting check that stops terminating fails this test instead of hanging it.
set local statement_timeout = '10s';

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values (
  '76000000-0000-0000-0000-000000000001', 'authenticated', 'authenticated',
  'category-nesting@example.test', '', timezone('utc', now()),
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Category Nesting","language":"en","wallet_currency_id":1}',
  timezone('utc', now()), timezone('utc', now())
);

set local role authenticated;

-- 1. Valid nesting, the depth limit and cycle rejection work as before.
do $$
declare
  v_owner constant uuid := '76000000-0000-0000-0000-000000000001';
  v_a constant uuid := '77000000-0000-0000-0000-000000000001';
  v_b constant uuid := '77000000-0000-0000-0000-000000000002';
  v_c constant uuid := '77000000-0000-0000-0000-000000000003';
  v_d constant uuid := '77000000-0000-0000-0000-000000000004';
  v_group uuid;
  v_error text;
begin
  perform set_config('request.jwt.claim.sub', v_owner::text, true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_owner, 'role', 'authenticated')::text,
    true
  );

  insert into public.categories_group (owner_id, name)
  values (v_owner, 'Nesting test group')
  returning id into v_group;

  insert into public.categories (id, owner_id, group_id, name) values
    (v_a, v_owner, v_group, 'Nesting A'),
    (v_b, v_owner, v_group, 'Nesting B'),
    (v_c, v_owner, v_group, 'Nesting C'),
    (v_d, v_owner, v_group, 'Nesting D');

  update public.categories set parent_id = v_a where id = v_b;
  update public.categories set parent_id = v_b where id = v_c;

  v_error := null;
  begin
    update public.categories set parent_id = v_c where id = v_d;
  exception when check_violation then
    v_error := sqlerrm;
  end;

  if v_error is distinct from 'Categories can be nested up to 3 levels.' then
    raise exception 'A fourth nesting level below the tree was accepted: %', v_error;
  end if;

  v_error := null;
  begin
    update public.categories set parent_id = v_d where id = v_a;
  exception when check_violation then
    v_error := sqlerrm;
  end;

  if v_error is distinct from 'Categories can be nested up to 3 levels.' then
    raise exception 'A three-level subtree moved under a parent: %', v_error;
  end if;

  v_error := null;
  begin
    update public.categories set parent_id = v_c where id = v_a;
  exception when check_violation then
    v_error := sqlerrm;
  end;

  if v_error is distinct from 'Category nesting cannot contain cycles.' then
    raise exception 'A nesting cycle was accepted: %', v_error;
  end if;
end;
$$;

reset role;

-- 2. The check holds the owner's nesting lock until commit, so a concurrent
-- parent change waits and then sees this one.
do $$
declare
  v_key constant bigint := hashtextextended('76000000-0000-0000-0000-000000000001', 713071003);
begin
  if not exists (
    select 1
    from pg_locks
    where locktype = 'advisory'
      and pid = pg_backend_pid()
      and granted
      and objsubid = 1
      and classid = ((v_key >> 32) & 4294967295)::oid
      and objid = (v_key & 4294967295)::oid
  ) then
    raise exception 'Category nesting check did not take the owner lock';
  end if;
end;
$$;

-- 3. A cycle committed before nesting checks were serialized. A and B are
-- each other's parent and C stays under B.
alter table public.categories disable trigger validate_category_nesting_on_write;

update public.categories
set parent_id = '77000000-0000-0000-0000-000000000002'
where id = '77000000-0000-0000-0000-000000000001';

alter table public.categories enable trigger validate_category_nesting_on_write;

set local role authenticated;

do $$
declare
  v_owner constant uuid := '76000000-0000-0000-0000-000000000001';
  v_a constant uuid := '77000000-0000-0000-0000-000000000001';
  v_b constant uuid := '77000000-0000-0000-0000-000000000002';
  v_c constant uuid := '77000000-0000-0000-0000-000000000003';
  v_group uuid;
  v_error text;
begin
  select group_id into v_group from public.categories where id = v_a;

  -- Adding a child to a node of the cycle ends with an error.
  v_error := null;
  begin
    insert into public.categories (owner_id, group_id, name, parent_id)
    values (v_owner, v_group, 'Nesting E', v_a);
  exception when check_violation then
    v_error := sqlerrm;
  end;

  if v_error is distinct from 'Categories can be nested up to 3 levels.' then
    raise exception 'A child was added below a nesting cycle: %', v_error;
  end if;

  v_error := null;
  begin
    update public.categories set parent_id = v_a where id = v_b;
  exception when check_violation then
    v_error := sqlerrm;
  end;

  if v_error is distinct from 'Category nesting cannot contain cycles.' then
    raise exception 'A parent inside a nesting cycle was accepted: %', v_error;
  end if;

  -- The owner breaks the cycle with an ordinary parent change.
  update public.categories set parent_id = null where id = v_a;

  if exists (select 1 from public.categories where id = v_a and parent_id is not null)
     or not exists (select 1 from public.categories where id = v_b and parent_id = v_a)
     or not exists (select 1 from public.categories where id = v_c and parent_id = v_b) then
    raise exception 'Moving a category to the top level did not break the cycle';
  end if;
end;
$$;

reset role;

rollback;
