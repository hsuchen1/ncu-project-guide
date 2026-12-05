-- Keep collaboration history and the private project when its owner withdraws a listing.
alter table public.campus_posts add column published boolean not null default true;
alter policy read_posts on public.campus_posts using (published);
