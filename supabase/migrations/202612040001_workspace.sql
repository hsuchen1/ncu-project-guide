create table public.projects (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users on delete cascade,
 brief text not null check (length(brief) between 1 and 4000),
 plan jsonb, history jsonb not null default '[]', proposal jsonb,
 revision integer not null default 0, created_at timestamptz not null default now()
);
alter table public.projects enable row level security;
create policy own_projects on public.projects for all to authenticated
 using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
grant select,insert,update,delete on public.projects to authenticated;

create table public.partner_profiles (
 user_id uuid primary key default auth.uid() references auth.users on delete cascade,
 name text not null, skills text not null, hours integer not null check(hours between 1 and 168),
 period text not null, available boolean not null default false
);
alter table public.partner_profiles enable row level security;
create policy discover on public.partner_profiles for select to authenticated using (available or user_id = (select auth.uid()));
create policy edit_profile on public.partner_profiles for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select,insert,update,delete on public.partner_profiles to authenticated;

create table public.invitations (
 id uuid primary key default gen_random_uuid(), sender uuid not null default auth.uid() references auth.users on delete cascade,
 recipient uuid not null references public.partner_profiles(user_id) on delete cascade,
 project_id uuid not null references public.projects on delete cascade, message text not null check(length(message) between 1 and 500),
 status text not null default 'pending' check(status in ('pending','accepted','declined')),
 unique(project_id,recipient), check(sender <> recipient)
);
alter table public.invitations enable row level security;
create policy invitations_read on public.invitations for select to authenticated using ((select auth.uid()) in (sender,recipient));
create policy invitations_send on public.invitations for insert to authenticated with check (
 sender = (select auth.uid()) and status = 'pending' and exists(select 1 from public.projects p where p.id=project_id and p.owner_id=(select auth.uid()))
 and exists(select 1 from public.partner_profiles p where p.user_id=recipient and p.available)
);
create policy invitations_reply on public.invitations for update to authenticated using (recipient=(select auth.uid()) and status='pending')
 with check(recipient=(select auth.uid()) and status in ('accepted','declined'));
revoke all on public.invitations from authenticated,anon;
grant select,insert,update(status) on public.invitations to authenticated;
