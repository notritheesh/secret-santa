create table students (
  id serial primary key,
  name text not null,
  email text not null unique,
  recipient_id int references students(id),
  drawn_at timestamptz
);
create table otps (
  email text primary key,
  code_hash text not null,
  expires_at timestamptz not null,
  attempts int not null default 0,
  last_sent timestamptz not null default now(),
  window_start timestamptz not null default now(),
  sends int not null default 1
);
