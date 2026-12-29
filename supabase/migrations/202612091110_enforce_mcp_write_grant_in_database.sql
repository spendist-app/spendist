-- Enforce the MCP write grant in the database.
--
-- An OAuth access token is an ordinary Supabase user token. Until now the
-- user's read-only decision (`spendist_mcp_write = false`) was enforced only by
-- the MCP server and the MCP transaction RPCs, so a client the user approved
-- read-only could still write through the Data API (RLS checks ownership only)
-- or through SECURITY DEFINER RPCs such as the Allowance, mortgage and
-- recurring-payment functions.
--
-- A BEFORE row trigger on every table that holds a user's rows now refuses the
-- write when the request's token carries an OAuth `client_id` without the
-- `spendist_mcp_write` claim. Triggers fire for direct table writes and for
-- writes made inside SECURITY DEFINER functions alike, because the request's
-- JWT claims stay set for the whole database transaction. Storage objects get
-- the same rule as RESTRICTIVE policies.
--
-- First-party sessions, the service role and scheduled jobs carry no
-- `client_id` claim, and clients the user allowed to change data carry the
-- grant; none of them is affected.

create or replace function public.reject_read_only_oauth_client_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if coalesce(auth.jwt()->>'client_id', '') <> ''
     and coalesce((auth.jwt()->>'spendist_mcp_write')::boolean, false) is not true then
    raise exception 'This client has no write access to Spendist'
      using errcode = '42501';
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;

  return new;
end;
$$;

revoke all on function public.reject_read_only_oauth_client_write()
  from public, anon, authenticated;

-- Shared reference data (currencies, exchange_rates, exchange_rate_sync_runs,
-- wibor_rates) is written only by the service role and is not listed.
do $$
declare
  v_table text;
begin
  foreach v_table in array array[
    'profiles',
    'wallets',
    'categories_group',
    'categories',
    'tags',
    'places',
    'transactions',
    'transaction_tags',
    'recurring_transactions',
    'recurring_transaction_tags',
    'recurring_transaction_occurrences',
    'notifications',
    'allowance_invitations',
    'allowance_connections',
    'allowance_delegated_expenses',
    'mortgage_loans',
    'mortgage_rate_periods',
    'mortgage_overpayments',
    'mortgage_holidays',
    'mortgage_schedule_entries',
    'mcp_audit_events',
    'mcp_delete_confirmations',
    'mcp_place_merge_confirmations',
    'mcp_client_write_grants'
  ] loop
    execute format(
      'drop trigger if exists reject_read_only_oauth_client_write on public.%I',
      v_table
    );
    execute format(
      'create trigger reject_read_only_oauth_client_write
         before insert or update or delete on public.%I
         for each row execute function public.reject_read_only_oauth_client_write()',
      v_table
    );
  end loop;
end;
$$;

drop policy if exists "Read-only OAuth clients cannot upload objects"
  on storage.objects;
create policy "Read-only OAuth clients cannot upload objects"
  on storage.objects
  as restrictive
  for insert
  to authenticated
  with check (
    coalesce(auth.jwt()->>'client_id', '') = ''
    or coalesce((auth.jwt()->>'spendist_mcp_write')::boolean, false)
  );

drop policy if exists "Read-only OAuth clients cannot update objects"
  on storage.objects;
create policy "Read-only OAuth clients cannot update objects"
  on storage.objects
  as restrictive
  for update
  to authenticated
  using (
    coalesce(auth.jwt()->>'client_id', '') = ''
    or coalesce((auth.jwt()->>'spendist_mcp_write')::boolean, false)
  );

drop policy if exists "Read-only OAuth clients cannot delete objects"
  on storage.objects;
create policy "Read-only OAuth clients cannot delete objects"
  on storage.objects
  as restrictive
  for delete
  to authenticated
  using (
    coalesce(auth.jwt()->>'client_id', '') = ''
    or coalesce((auth.jwt()->>'spendist_mcp_write')::boolean, false)
  );
