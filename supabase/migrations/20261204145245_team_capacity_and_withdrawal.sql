create function public.check_team_capacity() returns trigger
language plpgsql security definer set search_path='' as $$
declare cap integer; occupied integer; member uuid;
begin
  if new.status <> 'accepted' then return new; end if;
  if tg_table_name='campus_requests' then
    if new.kind <> 'apply' then return new; end if;
    member := new.sender;
  else
    member := new.recipient;
  end if;
  perform pg_advisory_xact_lock(hashtextextended(new.project_id::text,1));
  select case when card->>'targetMembers' ~ '^[0-9]{1,4}$' then (card->>'targetMembers')::integer end
    into cap from public.campus_posts where project_id=new.project_id;
  if cap is null then return new; end if;
  select case when bool_or(t.person=member) then 0 else 1+count(*) end into occupied
    from (select recipient as person from public.invitations where project_id=new.project_id and status='accepted'
      union select sender from public.campus_requests where project_id=new.project_id and kind='apply' and status='accepted') t;
  if occupied >= cap then raise exception '招募名額已滿'; end if;
  return new;
end $$;
revoke all on function public.check_team_capacity() from public,anon,authenticated;
create trigger check_invitation_seats before update of status on public.invitations for each row execute function public.check_team_capacity();
create trigger check_application_seats before update of status on public.campus_requests for each row execute function public.check_team_capacity();
create policy withdraw_pending_invitation on public.invitations for delete to authenticated using(sender=(select auth.uid()) and status='pending');
grant delete on public.invitations to authenticated;
