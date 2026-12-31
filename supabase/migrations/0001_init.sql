-- Cuarenta: esquema inicial
create schema if not exists private;

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  size_band text not null check (size_band in ('1-10','11-50','51-250','251+')),
  rfc text check (rfc is null or char_length(rfc) between 12 and 13),
  timezone text not null default 'America/Mexico_City',
  is_sample boolean not null default false,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

create table public.employees (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id),
  name text not null check (char_length(name) between 2 and 120),
  email text,
  curp text check (curp is null or char_length(curp) = 18),
  position text not null default 'Sin puesto',
  area text not null default 'General',
  shift text not null default 'diurna' check (shift in ('diurna','mixta','nocturna')),
  weekly_hours numeric(4,1) not null default 48 check (weekly_hours between 1 and 100),
  monthly_salary numeric(12,2) check (monthly_salary is null or monthly_salary >= 0),
  is_minor boolean not null default false,
  registry_exempt boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (id, company_id)
);
create index on public.employees (company_id, active);

create table public.memberships (
  user_id uuid primary key references auth.users(id) on delete cascade,
  company_id uuid not null references public.companies(id),
  employee_id uuid unique,
  role text not null check (role in ('admin','employee')),
  created_at timestamptz not null default now(),
  foreign key (employee_id, company_id) references public.employees(id, company_id)
);
create index on public.memberships (company_id);

-- Separado de employees: la persona no debe poder leer su token ni su posicion en la matriz.
create table public.invites (
  employee_id uuid primary key,
  company_id uuid not null,
  token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  foreign key (employee_id, company_id) references public.employees(id, company_id) on delete cascade
);
create index on public.invites (company_id);

create table public.talent (
  employee_id uuid primary key,
  company_id uuid not null,
  performance smallint not null check (performance between 1 and 3),
  potential smallint not null check (potential between 1 and 3),
  note text check (char_length(note) <= 600),
  updated_by uuid default auth.uid(),
  updated_at timestamptz not null default now(),
  foreign key (employee_id, company_id) references public.employees(id, company_id) on delete cascade
);
create index on public.talent (company_id);

create table public.talent_history (
  id bigint generated always as identity primary key,
  employee_id uuid not null references public.employees(id) on delete cascade,
  company_id uuid not null,
  performance smallint not null,
  potential smallint not null,
  note text,
  changed_by uuid,
  changed_at timestamptz not null default now()
);
create index on public.talent_history (employee_id, changed_at desc);

create table public.time_events (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  employee_id uuid not null,
  kind text not null check (kind in ('in','out','break_start','break_end','void')),
  at timestamptz not null,
  source text not null check (source in ('clock','correction','sample')),
  voids uuid unique references public.time_events(id),
  recorded_by uuid,
  recorded_at timestamptz not null default now(),
  check ((kind = 'void') = (voids is not null)),
  foreign key (employee_id, company_id) references public.employees(id, company_id)
);
create index on public.time_events (company_id, at);
create index on public.time_events (employee_id, at);

create table public.corrections (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  employee_id uuid not null,
  event_id uuid references public.time_events(id),
  kind text not null check (kind in ('in','out','break_start','break_end')),
  at timestamptz not null,
  reason text not null check (char_length(reason) between 3 and 400),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  requested_by uuid not null,
  requested_at timestamptz not null default now(),
  resolved_by uuid,
  resolved_at timestamptz,
  foreign key (employee_id, company_id) references public.employees(id, company_id)
);
create index on public.corrections (company_id, status);
create index on public.corrections (employee_id);

create table public.incidents (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  employee_id uuid not null,
  kind text not null check (kind in ('vacaciones','incapacidad','permiso','comision','falta_justificada','falla_tecnica')),
  starts_on date not null,
  ends_on date not null,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on),
  foreign key (employee_id, company_id) references public.employees(id, company_id)
);
create index on public.incidents (company_id, starts_on);
create index on public.incidents (employee_id);

create table public.ai_reports (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id),
  employee_id uuid references public.employees(id) on delete cascade,
  kind text not null check (kind in ('transition','growth')),
  content jsonb not null,
  created_at timestamptz not null default now()
);
create index on public.ai_reports (company_id, kind, created_at desc);
create index on public.ai_reports (employee_id);

create table public.ai_usage (
  id bigint generated always as identity primary key,
  company_id uuid not null references public.companies(id),
  at timestamptz not null default now()
);
create index on public.ai_usage (at);

-- Helpers de autorizacion (fuera del esquema expuesto)
create function private.is_admin(c uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.memberships m
    where m.user_id = (select auth.uid()) and m.company_id = c and m.role = 'admin')
$$;
create function private.my_company() returns uuid
language sql stable security definer set search_path = '' as $$
  select company_id from public.memberships where user_id = (select auth.uid())
$$;
create function private.my_employee() returns uuid
language sql stable security definer set search_path = '' as $$
  select employee_id from public.memberships where user_id = (select auth.uid())
$$;
grant usage on schema private to authenticated;
revoke all on all functions in schema private from public;
grant execute on all functions in schema private to authenticated;

-- El registro es inalterable: solo se agrega. Unica salida: borrar datos de ejemplo.
create function private.protect_time_events() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' and old.source = 'sample' then return old; end if;
  raise exception 'El registro de jornada es inalterable';
end $$;
create trigger time_events_append_only before update or delete on public.time_events
  for each row execute function private.protect_time_events();

create function private.log_talent() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  insert into public.talent_history(employee_id, company_id, performance, potential, note, changed_by)
  values (new.employee_id, new.company_id, new.performance, new.potential, new.note, auth.uid());
  return new;
end $$;
create trigger talent_log before insert or update on public.talent
  for each row execute function private.log_talent();

create function private.make_invite() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.invites(employee_id, company_id) values (new.id, new.company_id);
  return new;
end $$;
create trigger employees_invite after insert on public.employees
  for each row execute function private.make_invite();

-- RLS
alter table public.companies enable row level security;
alter table public.employees enable row level security;
alter table public.memberships enable row level security;
alter table public.invites enable row level security;
alter table public.talent enable row level security;
alter table public.talent_history enable row level security;
alter table public.time_events enable row level security;
alter table public.corrections enable row level security;
alter table public.incidents enable row level security;
alter table public.ai_reports enable row level security;
alter table public.ai_usage enable row level security;

create policy company_read on public.companies for select to authenticated using (id = (select private.my_company()));
create policy company_edit on public.companies for update to authenticated
  using ((select private.is_admin(id))) with check ((select private.is_admin(id)));
create policy member_self on public.memberships for select to authenticated
  using (user_id = (select auth.uid()) or private.is_admin(company_id));
create policy emp_read on public.employees for select to authenticated
  using (id = (select private.my_employee()) or private.is_admin(company_id));
create policy emp_insert on public.employees for insert to authenticated with check (private.is_admin(company_id));
create policy emp_update on public.employees for update to authenticated
  using (private.is_admin(company_id)) with check (private.is_admin(company_id));
create policy invite_admin on public.invites for select to authenticated using (private.is_admin(company_id));
create policy talent_admin on public.talent for all to authenticated
  using (private.is_admin(company_id)) with check (private.is_admin(company_id));
create policy talent_history_admin on public.talent_history for select to authenticated using (private.is_admin(company_id));
create policy events_read on public.time_events for select to authenticated
  using (employee_id = (select private.my_employee()) or private.is_admin(company_id));
create policy corr_read on public.corrections for select to authenticated
  using (employee_id = (select private.my_employee()) or private.is_admin(company_id));
create policy inc_read on public.incidents for select to authenticated
  using (employee_id = (select private.my_employee()) or private.is_admin(company_id));
create policy inc_write on public.incidents for insert to authenticated with check (private.is_admin(company_id));
create policy ai_read on public.ai_reports for select to authenticated using (private.is_admin(company_id));
create policy ai_write on public.ai_reports for insert to authenticated with check (private.is_admin(company_id));

-- Permisos: minimo necesario
revoke all on all tables in schema public from anon, authenticated;
grant select on public.companies, public.employees, public.memberships, public.invites, public.talent,
  public.talent_history, public.time_events, public.corrections, public.incidents, public.ai_reports to authenticated;
grant update (name, size_band, rfc, timezone) on public.companies to authenticated;
grant insert (company_id, name, email, curp, position, area, shift, weekly_hours, monthly_salary, is_minor, registry_exempt) on public.employees to authenticated;
grant update (name, email, curp, position, area, shift, weekly_hours, monthly_salary, is_minor, registry_exempt, active) on public.employees to authenticated;
grant insert, update, delete on public.talent to authenticated;
grant insert (company_id, employee_id, kind, starts_on, ends_on) on public.incidents to authenticated;
grant insert (company_id, employee_id, kind, content) on public.ai_reports to authenticated;

-- RPC
create function public.create_company(p_name text, p_size text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare c uuid;
begin
  if auth.uid() is null then raise exception 'Inicia sesión'; end if;
  if exists (select 1 from public.memberships where user_id = auth.uid()) then
    raise exception 'Tu cuenta ya pertenece a una empresa';
  end if;
  insert into public.companies(name, size_band, created_by) values (trim(p_name), p_size, auth.uid()) returning id into c;
  insert into public.memberships(user_id, company_id, role) values (auth.uid(), c, 'admin');
  return c;
end $$;

create function public.invite_info(p_token uuid) returns table(company text, person text)
language sql stable security definer set search_path = '' as $$
  select c.name, split_part(e.name, ' ', 1)
  from public.invites i join public.employees e on e.id = i.employee_id join public.companies c on c.id = i.company_id
  where i.token = p_token and i.accepted_at is null and i.created_at > now() - interval '30 days' and e.active
$$;

create function public.accept_invite(p_token uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare i public.invites;
begin
  if auth.uid() is null then raise exception 'Inicia sesión'; end if;
  select inv.* into i from public.invites inv join public.employees e on e.id = inv.employee_id
    where inv.token = p_token and inv.accepted_at is null
      and inv.created_at > now() - interval '30 days' and e.active for update of inv;
  if not found then raise exception 'La invitación ya se usó o venció. Pide un enlace nuevo a RH'; end if;
  if exists (select 1 from public.memberships where user_id = auth.uid() and (employee_id is not null or company_id <> i.company_id)) then
    raise exception 'Tu cuenta ya está vinculada';
  end if;
  insert into public.memberships(user_id, company_id, employee_id, role)
    values (auth.uid(), i.company_id, i.employee_id, 'employee')
    on conflict (user_id) do update set employee_id = excluded.employee_id;
  update public.invites set accepted_at = now() where employee_id = i.employee_id;
end $$;

create function public.renew_invite(p_employee uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare t uuid;
begin
  update public.invites set token = gen_random_uuid(), created_at = now()
    where employee_id = p_employee and accepted_at is null and private.is_admin(company_id) returning token into t;
  if t is null then raise exception 'No se pudo renovar la invitación'; end if;
  return t;
end $$;

create function public.set_role(p_employee uuid, p_role text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.memberships set role = p_role
    where employee_id = p_employee and user_id <> auth.uid() and private.is_admin(company_id);
  if not found then raise exception 'No se pudo cambiar el acceso'; end if;
end $$;

-- La hora la pone el servidor, nunca el dispositivo.
create function public.clock(p_kind text) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare e public.employees; last_kind text; last_at timestamptz; ok boolean;
begin
  select * into e from public.employees where id = private.my_employee() and active for update;
  if not found then raise exception 'Tu cuenta no tiene un perfil activo'; end if;
  select t.kind, t.at into last_kind, last_at from public.time_events t
    where t.employee_id = e.id and t.kind <> 'void'
      and not exists (select 1 from public.time_events v where v.voids = t.id)
    order by t.at desc, t.recorded_at desc limit 1;
  -- Una entrada sin salida de hace mas de 16 h no bloquea el dia siguiente.
  if last_at < now() - interval '16 hours' then last_kind := 'out'; end if;
  last_kind := coalesce(last_kind, 'out');
  ok := case p_kind
    when 'in' then last_kind = 'out'
    when 'out' then last_kind in ('in','break_end','break_start')
    when 'break_start' then last_kind in ('in','break_end')
    when 'break_end' then last_kind = 'break_start'
    else false end;
  if not ok then raise exception 'Ese registro no corresponde a tu estado actual. Actualiza la página'; end if;
  insert into public.time_events(company_id, employee_id, kind, at, source, recorded_by)
    values (e.company_id, e.id, p_kind, now(), 'clock', auth.uid());
  return now();
end $$;

create function private.apply_correction(c public.corrections) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if c.event_id is not null then
    insert into public.time_events(company_id, employee_id, kind, at, source, voids, recorded_by)
      values (c.company_id, c.employee_id, 'void', now(), 'correction', c.event_id, auth.uid());
  end if;
  insert into public.time_events(company_id, employee_id, kind, at, source, recorded_by)
    values (c.company_id, c.employee_id, c.kind, c.at, 'correction', auth.uid());
end $$;
revoke all on function private.apply_correction(public.corrections) from public, authenticated;

create function public.request_correction(p_employee uuid, p_event uuid, p_kind text, p_at timestamptz, p_reason text) returns text
language plpgsql security definer set search_path = '' as $$
declare comp uuid; adm boolean; c public.corrections; ev public.time_events;
begin
  select company_id into comp from public.employees where id = p_employee;
  adm := coalesce(private.is_admin(comp), false);
  if not adm and p_employee is distinct from private.my_employee() then raise exception 'Sin permiso'; end if;
  if p_at > now() then raise exception 'La hora no puede estar en el futuro'; end if;
  if p_event is not null then
    select * into ev from public.time_events where id = p_event and employee_id = p_employee and kind <> 'void';
    if not found then raise exception 'Registro no encontrado'; end if;
    if exists (select 1 from public.time_events where voids = p_event) then raise exception 'Ese registro ya fue corregido'; end if;
  end if;
  if not adm and coalesce(ev.at, p_at) < now() - interval '15 days' then
    raise exception 'El plazo para pedir una corrección es de 15 días';
  end if;
  insert into public.corrections(company_id, employee_id, event_id, kind, at, reason, status, requested_by, resolved_by, resolved_at)
    values (comp, p_employee, p_event, coalesce(ev.kind, p_kind), p_at, trim(p_reason),
      case when adm then 'approved' else 'pending' end, auth.uid(),
      case when adm then auth.uid() end, case when adm then now() end) returning * into c;
  if adm then perform private.apply_correction(c); end if;
  return c.status;
end $$;

create function public.resolve_correction(p_id uuid, p_approve boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.corrections;
begin
  select * into c from public.corrections where id = p_id and status = 'pending' and private.is_admin(company_id) for update;
  if not found then raise exception 'La solicitud ya fue atendida'; end if;
  if p_approve then perform private.apply_correction(c); end if;
  update public.corrections set status = case when p_approve then 'approved' else 'rejected' end,
    resolved_by = auth.uid(), resolved_at = now() where id = p_id;
end $$;

-- Protege la llave de IA: 10 por empresa y 300 globales por dia.
create function public.reserve_ai_call() returns void
language plpgsql security definer set search_path = '' as $$
declare c uuid := private.my_company();
begin
  if not coalesce(private.is_admin(c), false) then raise exception 'Sin permiso'; end if;
  perform pg_advisory_xact_lock(4040);
  if (select count(*) from public.ai_usage where company_id = c and at > now() - interval '1 day') >= 10
    then raise exception 'Llegaste al límite de 10 análisis por día'; end if;
  if (select count(*) from public.ai_usage where at > now() - interval '1 day') >= 300
    then raise exception 'La IA está saturada hoy. Intenta mañana'; end if;
  insert into public.ai_usage(company_id) values (c);
end $$;

create function public.load_sample() returns void
language plpgsql security definer set search_path = '' as $$
declare c public.companies; r record; e uuid; d date; h numeric; t_in timestamptz; brk int; i int := 0; today date;
begin
  select * into c from public.companies where id = private.my_company() and private.is_admin(id) for update;
  if not found then raise exception 'Sin permiso'; end if;
  if exists (select 1 from public.employees where company_id = c.id) then raise exception 'Tu empresa ya tiene personas'; end if;
  update public.companies set is_sample = true where id = c.id;
  today := (now() at time zone c.timezone)::date;
  for r in select * from (values
    ('Mariana Solís','Jefa de planta','Operaciones','diurna',52,31000,3,3),
    ('Iván Cordero','Operador CNC','Operaciones','diurna',54,14500,3,2),
    ('Lucía Barrera','Operadora de línea','Operaciones','mixta',50,11800,2,2),
    ('Tomás Arriaga','Operador de línea','Operaciones','mixta',50,11800,2,1),
    ('Rocío Medina','Control de calidad','Operaciones','diurna',48,16200,3,3),
    ('Saúl Pineda','Mantenimiento','Operaciones','nocturna',52,17400,2,2),
    ('Abril Fuentes','Operadora de línea','Operaciones','diurna',48,11800,1,2),
    ('Joel Cisneros','Montacarguista','Logística','diurna',56,12900,3,2),
    ('Nadia Robles','Coordinadora de rutas','Logística','diurna',50,19800,3,3),
    ('Efraín Luna','Almacenista','Logística','diurna',48,11200,2,1),
    ('Karla Benítez','Almacenista','Logística','mixta',48,11200,2,2),
    ('Óscar Villegas','Chofer','Logística','diurna',52,13600,1,1),
    ('Renata Quiroz','Ejecutiva de cuenta','Ventas','diurna',45,21000,3,3),
    ('Bruno Escobedo','Ejecutivo de cuenta','Ventas','diurna',45,21000,2,3),
    ('Pamela Ortega','Asesora de mostrador','Ventas','mixta',48,10900,2,2),
    ('Hugo Zamora','Asesor de mostrador','Ventas','mixta',48,10900,1,2),
    ('Ximena Duarte','Analista contable','Administración','diurna',44,18500,3,2),
    ('Leonel Rivas','Tesorería','Administración','diurna',42,22400,2,2),
    ('Inés Carranza','Recursos humanos','Administración','diurna',42,20100,3,3),
    ('Mateo Galindo','Soporte técnico','Tecnología','diurna',46,19700,2,3),
    ('Fernanda Tapia','Desarrolladora','Tecnología','diurna',44,34000,3,3),
    ('Gael Montoya','Auxiliar de sistemas','Tecnología','diurna',40,13200,1,3)
  ) v(name, pos, area, shift, hrs, salary, perf, pot) loop
    i := i + 1;
    insert into public.employees(company_id, name, position, area, shift, weekly_hours, monthly_salary)
      values (c.id, r.name, r.pos, r.area, r.shift, r.hrs, r.salary) returning id into e;
    if i % 9 <> 0 then
      insert into public.talent(employee_id, company_id, performance, potential) values (e, c.id, r.perf, r.pot);
    end if;
    for d in select g::date from generate_series(date_trunc('week', today)::date - 14, today, interval '1 day') g loop
      continue when extract(isodow from d) = 7;
      h := r.hrs / 6.0; brk := 30 + (i * 7 + extract(day from d)::int * 5) % 25;
      t_in := (d + case r.shift when 'nocturna' then time '21:00' when 'mixta' then time '13:00' else time '08:00' end)
        at time zone c.timezone + make_interval(mins => (i * 13 + extract(day from d)::int * 11) % 18 - 9);
      insert into public.time_events(company_id, employee_id, kind, at, source)
      select c.id, e, k, a, 'sample' from (values
        ('in', t_in), ('break_start', t_in + interval '4 hours'),
        ('break_end', t_in + interval '4 hours' + make_interval(mins => brk)),
        ('out', t_in + make_interval(mins => brk + round(h * 60)::int + (i + extract(day from d)::int) % 9 - 4))
      ) x(k, a) where a <= now();
    end loop;
  end loop;
end $$;

create function public.clear_sample() returns void
language plpgsql security definer set search_path = '' as $$
declare c uuid;
begin
  select id into c from public.companies where id = private.my_company() and is_sample and private.is_admin(id) for update;
  if c is null then raise exception 'No hay datos de ejemplo'; end if;
  if exists (select 1 from public.time_events where company_id = c and source <> 'sample') then
    raise exception 'Ya hay registros reales sobre el ejemplo; no se pueden borrar';
  end if;
  update public.memberships set employee_id = null where company_id = c and role = 'admin';
  delete from public.memberships where company_id = c and role = 'employee';
  delete from public.corrections where company_id = c;
  delete from public.incidents where company_id = c;
  delete from public.ai_reports where company_id = c;
  delete from public.time_events where company_id = c;
  delete from public.employees where company_id = c;
  update public.companies set is_sample = false where id = c;
end $$;

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
grant execute on function public.invite_info(uuid) to anon;
