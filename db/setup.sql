create schema if not exists pitch;
set search_path=pitch,pg_catalog;
create table if not exists games(
 id uuid primary key default gen_random_uuid(), owner_id text not null,
 day date not null, court int not null, hr int not null, duration int not null,
 players int not null, price int not null, status text not null, created timestamptz default now()
);
create index if not exists by_owner on games(owner_id);
create table if not exists slots(day date,court int,hr int,game uuid references games, primary key(day,court,hr));
create table if not exists limits(bucket text primary key, hits int, expires timestamptz);
create table if not exists staff(session_id text primary key,expires timestamptz);
create table if not exists invites(code uuid primary key default gen_random_uuid(), expires timestamptz default now()+interval '5 minutes');
create table if not exists events(id bigint generated always as identity, action text, game uuid, at_time timestamptz default now());
create table if not exists venue(court int primary key, base int not null, note text not null);
insert into venue values(1,350000,'Rumput sintetis, ruang ganti, pancuran dan parkir motor.'),(2,450000,'Rumput sintetis, tribun beratap, loker dan pancuran.') on conflict do nothing;

create or replace function public.matchday(uid text,ipkey text,b jsonb) returns jsonb
language plpgsql security definer set search_path=pitch,pg_catalog,pg_temp as $$
declare
 act text:=b->>'act'; d date:=(b->>'day')::date; c int:=(b->>'court')::int;
 h int:=(b->>'hr')::int; n int:=(b->>'duration')::int; p int:=(b->>'players')::int;
 gid uuid:=(b->>'id')::uuid; localtime_now timestamp:=now() at time zone 'Asia/Makassar';
 boss boolean:=exists(select from staff where session_id=uid and expires>now());
 old games; amount int; counter int; page int:=greatest(0,least((b->>'page')::int,1000));
begin
 if b->>'page' is null then page:=0; end if;
 if act is null or act not in ('list','book','block','cancel','move','login','logout','edit','arrive') or d is null or d-localtime_now::date not between -30 and 30 then return '{"error":"Pilih tanggal dalam rentang 30 hari."}'; end if;
 delete from limits where expires<now();
 insert into limits values (ipkey||case when act='list' then 'r' else 'w' end,1,now()+interval '1 minute')
 on conflict(bucket) do update set hits=limits.hits+1 returning hits into counter;
 if counter>(case when act='list' then 90 else 12 end) then return '{"error":"Terlalu sering mencoba. Tunggu satu menit."}'; end if;
 if act='login' then
   delete from invites where code=(b->>'code')::uuid and expires>now();
   if not found then return '{"error":"Kode salah atau kedaluwarsa."}'; end if;
   insert into staff values(uid,now()+interval '2 hours') on conflict(session_id) do update set expires=excluded.expires;
   boss:=true;
 elsif act='logout' then delete from staff where session_id=uid; boss:=false;
 elsif act in ('block','edit','arrive') and not boss then return '{"error":"Khusus pengelola."}';
 elsif act='edit' then
   if c is null or c not in (1,2) or h is null or h not between 100000 and 2000000 or coalesce(length(trim(b->>'note')),0) not between 3 and 180 then return '{"error":"Periksa tarif dan fasilitas."}'; end if;
   update venue set base=h,note=trim(b->>'note') where court=c;
 elsif act in ('cancel','move','arrive') then
   select * into old from games where id=gid and (boss or owner_id=uid) and status in ('Dipesan','Ditutup') for update;
   if not found or (not boss and old.day+make_interval(hours=>old.hr)<localtime_now+interval '2 hours') then return '{"error":"Pesanan tidak bisa diubah. Batasnya dua jam sebelum main."}'; end if;
   if act='arrive' then
     if old.status<>'Dipesan' or old.day<>localtime_now::date then return '{"error":"Catat kehadiran pada hari main."}';end if;
     update games set status='Hadir' where id=gid;
   elsif act='cancel' then
     delete from slots where game=gid;
     update games set status='Batal' where id=gid;
   end if;
 end if;
 if act in ('book','block','move') then
   if c is null or c not in (1,2) or h is null or n is null or p is null or n not in (1,2,3) or h<6 or h+n>23 or p not between 2 and 30 or d+make_interval(hours=>h)<=localtime_now then return '{"error":"Periksa jam, durasi, dan jumlah pemain."}'; end if;
   if act='book' and not boss and (select count(*) from games where owner_id=uid and status='Dipesan' and day>=localtime_now::date)>=4 then return '{"error":"Maksimal empat pesanan aktif per perangkat."}'; end if;
   select sum(base+case when i>=17 then 150000 else 0 end+case when extract(isodow from d)>5 then 50000 else 0 end) into amount from venue,generate_series(h,h+n-1) i where court=c;
   if act='block' then amount:=0;
   elsif amount is distinct from (b->>'price')::int then return '{"error":"Tarif berubah. Muat ulang jadwal."}'; end if;
   begin
    if act='move' then
      if old.status<>'Dipesan' then return '{"error":"Pilih ulang pesanan aktif."}'; end if;
      delete from slots where game=gid;
      update games set day=d,court=c,hr=h,duration=n,players=p,price=amount where id=gid;
    else
      insert into games(owner_id,day,court,hr,duration,players,price,status) values(uid,d,c,h,n,p,amount,case when act='block' then 'Ditutup' else 'Dipesan' end) returning id into gid;
    end if;
    insert into slots select d,c,i,gid from generate_series(h,h+n-1) i;
   exception when unique_violation then return '{"error":"Jam ini sudah diambil. Pilih jam lain."}'; end;
 end if;
 if act<>'list' then insert into events(action,game) values(act,gid);end if;
 return jsonb_build_object('admin',boss,'id',gid,
 'fields',(select jsonb_agg(v order by court) from venue v),
 'slots',coalesce((select jsonb_agg(jsonb_build_array(court,hr)) from slots where day=d),'[]'),
 'mine',coalesce((select jsonb_agg(to_jsonb(g)-'owner_id') from (select * from games where owner_id=uid order by created desc limit 50) g),'[]'),
 'desk',case when boss then coalesce((select jsonb_agg(to_jsonb(g)-'owner_id' order by hr) from games g where day=d),'[]') end,
 'log',case when boss then (select jsonb_agg(t) from (select * from events order by id desc limit 10 offset page*10)t) end);
end $$;
revoke all on function public.matchday(text,text,jsonb) from public;
grant execute on function public.matchday(text,text,jsonb) to pitch_api;
