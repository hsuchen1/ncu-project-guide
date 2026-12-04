create table public.private_profiles(
 user_id uuid primary key default auth.uid() references auth.users on delete cascade,
 profile jsonb not null
);
alter table public.private_profiles enable row level security;
create policy my_profile on public.private_profiles for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
revoke all on public.private_profiles from anon,authenticated;
grant select,insert,update on public.private_profiles to authenticated;
create function public.save_workspace_profile(doc jsonb, weekly integer) returns void language plpgsql security invoker set search_path='' as $$
begin
 insert into public.private_profiles(profile) values(doc) on conflict(user_id) do update set profile=excluded.profile;
 insert into public.partner_profiles(name,skills,hours,period,available)
 values(doc->>'name',(select coalesce(string_agg(s, '、'),'') from jsonb_array_elements_text(doc->'skills') s), weekly,
 concat_ws(' 至 ',nullif(doc->>'startDate',''),nullif(doc->>'endDate','')),doc->>'availability'='open')
 on conflict(user_id) do update set name=excluded.name,skills=excluded.skills,hours=excluded.hours,period=excluded.period,available=excluded.available;
end $$;
revoke all on function public.save_workspace_profile(jsonb,integer) from public,anon;
grant execute on function public.save_workspace_profile(jsonb,integer) to authenticated;
