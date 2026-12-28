-- Ahmed Raza Shaikh — Portfolio: Supabase setup
-- ---------------------------------------------------------------
-- Ye poori file Supabase dashboard mein SQL Editor khol kar paste
-- karo aur "Run" dabao. Ek hi dafa chalani hai; dobara chalao to bhi
-- koi nuqsan nahi (sab kuch "if not exists" / "on conflict" hai).
--
-- Design: poora portfolio data (content, messages, remarks, owner
-- login) ek hi row mein JSON ki shakal mein rehta hai. Uploads
-- (media, CV, certificates) private Storage bucket mein jati hain.
-- Sirf server (Vercel function) service-role key se in tak pohanchta
-- hai — browser ko kabhi ye key nahi milti, is liye anon/public ke
-- liye koi policy nahi banai gayi.

-- 1) Data table: sirf ek row (id = 1), poora document jsonb mein.
create table if not exists public.portfolio_store (
  id integer primary key check (id = 1),
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Row Level Security ON, aur jaan boojh kar koi policy nahi:
-- anon/authenticated keys se is table tak koi nahi pohanch sakta.
-- Service-role key RLS ko bypass karti hai, aur wo sirf server par hai.
alter table public.portfolio_store enable row level security;

-- 2) Uploads ke liye private Storage bucket.
--    public = false: files seedha internet se nahi khulti; portfolio
--    server inhein /uploads/<name> par khud serve karta hai.
insert into storage.buckets (id, name, public)
values ('portfolio-uploads', 'portfolio-uploads', false)
on conflict (id) do update set public = false;

-- Storage par bhi koi anon policy nahi banani — service role hi
-- upload/download/delete karega.
