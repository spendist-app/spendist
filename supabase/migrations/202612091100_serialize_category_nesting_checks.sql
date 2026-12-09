-- The category nesting trigger checked the committed tree without a lock, so two
-- concurrent parent changes (A under B and B under A) could both pass and commit
-- a cycle. Its cycle-check and descendant walks had no depth limit, so any later
-- parent or group change, or child insert, on a node of such a cycle recursed
-- until the statement was cancelled, and the owner could not move a node out of
-- the cycle.
--
-- The trigger now holds a per-owner lock until commit, so a concurrent change
-- waits and then checks the tree that includes the earlier one. Every walk stops
-- after 10 levels (nesting allows 3), and the descendant walk does not follow
-- the stored parent of the row being written, which this write replaces. Valid
-- trees get the same results as before.

create or replace function public.validate_category_nesting()
returns trigger
language plpgsql
as $$
declare
  parent_group_id uuid;
  ancestor_depth integer;
  subtree_depth integer;
begin
  -- Serialize nesting changes per owner. In READ COMMITTED each query below
  -- takes a new snapshot after the lock is granted.
  perform pg_advisory_xact_lock(hashtextextended(new.owner_id::text, 713071003));

  if new.parent_id is null then
    ancestor_depth := 0;
  else
    if new.parent_id = new.id then
      raise exception 'A category cannot be its own parent.' using errcode = '23514';
    end if;

    select group_id
      into parent_group_id
    from public.categories
    where owner_id = new.owner_id
      and id = new.parent_id;

    if parent_group_id is null then
      raise exception 'Parent category does not exist.' using errcode = '23503';
    end if;

    if parent_group_id <> new.group_id then
      raise exception 'Parent category must belong to the same group.' using errcode = '23514';
    end if;

    with recursive ancestors as (
      select id, parent_id, 1 as depth
      from public.categories
      where owner_id = new.owner_id
        and id = new.parent_id

      union all

      select c.id, c.parent_id, ancestors.depth + 1
      from public.categories c
      join ancestors on ancestors.parent_id = c.id
      where c.owner_id = new.owner_id
        and ancestors.depth < 10
    )
    select coalesce(max(depth), 0)
      into ancestor_depth
    from ancestors;

    if exists (
      with recursive ancestors as (
        select id, parent_id, 1 as depth
        from public.categories
        where owner_id = new.owner_id
          and id = new.parent_id

        union all

        select c.id, c.parent_id, ancestors.depth + 1
        from public.categories c
        join ancestors on ancestors.parent_id = c.id
        where c.owner_id = new.owner_id
          and ancestors.depth < 10
      )
      select 1
      from ancestors
      where id = new.id
    ) then
      raise exception 'Category nesting cannot contain cycles.' using errcode = '23514';
    end if;
  end if;

  -- This write replaces the stored parent of new.id, so the walk never returns
  -- to new.id through it.
  with recursive descendants as (
    select id, parent_id, 1 as depth
    from public.categories
    where owner_id = new.owner_id
      and id = new.id

    union all

    select c.id, c.parent_id, descendants.depth + 1
    from public.categories c
    join descendants on c.parent_id = descendants.id
    where c.owner_id = new.owner_id
      and c.id <> new.id
      and descendants.depth < 10
  )
  select coalesce(max(depth), 1)
    into subtree_depth
  from descendants;

  if ancestor_depth + subtree_depth > 3 then
    raise exception 'Categories can be nested up to 3 levels.' using errcode = '23514';
  end if;

  return new;
end;
$$;
