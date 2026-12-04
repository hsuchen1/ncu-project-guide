-- Public matching profiles contain only a display name. Full contact data stays private.
alter table public.partner_profiles add column grade smallint check (grade between 1 and 6);
create function public.prepare_partner_profile() returns trigger
language plpgsql set search_path='' as $$
declare level text;
begin
  new.name := left(trim(new.name),1) || '〇〇';
  select profile->>'grade' into level from public.private_profiles where user_id=new.user_id;
  new.grade := case when level ~ '^[1-6]$' then level::smallint end;
  return new;
end $$;
create trigger prepare_matching_profile before insert or update on public.partner_profiles
for each row execute function public.prepare_partner_profile();
update public.partner_profiles set name=name;
revoke all on function public.prepare_partner_profile() from public, anon, authenticated;

-- Return a narrow project projection and ONLY the other consenting party's shared fields.
create function public.my_collaborations()
returns table(project_id uuid,owner_id uuid,partner_id uuid,title text,steps jsonb,name text,email text,contact text)
language sql stable security definer set search_path='' as $$
  with members as (
    select i.project_id,i.recipient as member from public.invitations i
    where i.status='accepted' and auth.uid() in (i.sender,i.recipient)
    union
    select r.project_id,r.sender from public.campus_requests r join public.campus_posts c on c.project_id=r.project_id
    where r.kind='apply' and r.status='accepted' and auth.uid() in (r.sender,c.owner_id)
  )
  select p.id,p.owner_id,m.member,
    coalesce(nullif(p.workflow#>>'{draft,title}',''),nullif(c.card->>'title',''),left(split_part(p.brief,chr(10),1),160)),
    coalesce((select jsonb_agg(s.value->>'title' order by s.ordinality)
      from jsonb_array_elements(case when jsonb_typeof(p.plan->'steps')='array' then p.plan->'steps' else '[]'::jsonb end)
      with ordinality s(value,ordinality) where jsonb_typeof(s.value->'title')='string'),'[]'::jsonb),
    pr.profile->>'name',pr.profile->>'email',pr.profile->>'contact'
  from members m join public.projects p on p.id=m.project_id
  left join public.campus_posts c on c.project_id=p.id
  left join public.private_profiles pr on pr.user_id=case when auth.uid()=p.owner_id then m.member else p.owner_id end
  where auth.uid() in (p.owner_id,m.member);
$$;
revoke all on function public.my_collaborations() from public, anon;
grant execute on function public.my_collaborations() to authenticated;
