alter table public.projects add column workflow jsonb not null default '{}';
alter table public.projects drop constraint projects_brief_check;
alter table public.projects add check(length(brief) between 1 and 90000);
create table public.campus_posts(
 project_id uuid primary key references public.projects on delete cascade,
 owner_id uuid not null default auth.uid(), card jsonb not null
);
alter table public.campus_posts enable row level security;
create policy read_posts on public.campus_posts for select to authenticated using(true);
create policy manage_posts on public.campus_posts for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid() and exists(select from public.projects where id=project_id and owner_id=auth.uid()));
grant select,insert,update on public.campus_posts to authenticated;
create table public.campus_requests(
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.campus_posts on delete cascade,
 sender uuid not null default auth.uid(), kind text not null check(kind in ('contact','apply')),
 message text not null check(length(message) between 1 and 3000), status text not null default 'pending' check(status in ('pending','accepted','declined')),
 unique(project_id,sender,kind)
);
alter table public.campus_requests enable row level security;
create policy send_request on public.campus_requests for insert to authenticated with check(sender=auth.uid() and status='pending' and exists(select from public.campus_posts p where p.project_id=campus_requests.project_id and p.owner_id<>auth.uid()));
create policy read_request on public.campus_requests for select to authenticated using(sender=auth.uid() or exists(select from public.campus_posts p where p.project_id=campus_requests.project_id and p.owner_id=auth.uid()));
create policy reply_request on public.campus_requests for update to authenticated using(status='pending' and exists(select from public.campus_posts p where p.project_id=campus_requests.project_id and p.owner_id=auth.uid())) with check(status in ('accepted','declined'));
revoke all on public.campus_requests from authenticated,anon;
grant insert,select,update(status) on public.campus_requests to authenticated;
create table public.ai_calls(user_id uuid not null default auth.uid(), request_id uuid not null, slot timestamptz not null default date_trunc('minute',now()), primary key(user_id,request_id));
alter table public.ai_calls enable row level security;
revoke all on public.ai_calls from anon,authenticated;
create function public.reserve_ai_call(call_id uuid) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then return false; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
 delete from public.ai_calls where user_id=auth.uid() and slot < now()-interval '1 day';
 if (select count(*) from public.ai_calls where user_id=auth.uid() and slot>=date_trunc('minute',now()))>=8 then return false; end if;
 insert into public.ai_calls(request_id) values(call_id) on conflict do nothing;
 return found;
end $$;
revoke all on function public.reserve_ai_call(uuid) from public,anon;
grant execute on function public.reserve_ai_call(uuid) to authenticated;
