-- PawBid portable PostgreSQL migration 0002: bookings and reviews

create table if not exists bookings (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references requests(id) on delete cascade,
  offer_id uuid not null unique references offers(id) on delete cascade,
  owner_user_id uuid not null references users(id) on delete cascade,
  provider_user_id uuid not null references users(id) on delete cascade,
  status text not null default 'pending_confirmation' check (status in ('pending_confirmation','confirmed','in_progress','completed','cancelled_by_owner','cancelled_by_provider','no_show','disputed')),
  scheduled_at timestamptz,
  accepted_total_ft bigint not null check (accepted_total_ft >= 0),
  currency char(3) not null default 'HUF',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);

create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references bookings(id) on delete set null,
  request_id uuid references requests(id) on delete set null,
  reviewer_user_id uuid not null references users(id) on delete cascade,
  reviewer_profile_id uuid references profiles(id) on delete set null,
  reviewed_profile_id uuid references profiles(id) on delete set null,
  reviewer_name text not null check (char_length(trim(reviewer_name)) >= 2),
  provider_name text not null check (char_length(trim(provider_name)) >= 2),
  context text,
  rating integer not null check (rating between 1 and 5),
  title text not null check (char_length(trim(title)) >= 3),
  body text not null check (char_length(trim(body)) >= 20),
  status text not null default 'published' check (status in ('published','hidden','reported')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists bookings_owner_idx on bookings(owner_user_id, created_at desc);
create index if not exists bookings_provider_idx on bookings(provider_user_id, created_at desc);
create index if not exists reviews_provider_idx on reviews(provider_name, created_at desc);
create index if not exists reviews_reviewer_idx on reviews(reviewer_user_id, created_at desc);
