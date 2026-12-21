create table if not exists conversations (
  id          uuid primary key,
  title       text not null default 'New chat',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists messages (
  id              uuid primary key,
  conversation_id uuid not null references conversations(id) on delete cascade,
  role            text not null check (role in ('user', 'assistant')),
  content         text not null,
  created_at      timestamptz not null default now()
);

create index if not exists messages_conv_idx
  on messages (conversation_id, created_at);

alter table conversations enable row level security;
alter table messages enable row level security;

notify pgrst, 'reload schema';

create table if not exists documents (
  id uuid primary key,
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists document_chunks (
  id uuid primary key,
  document_id uuid not null references documents(id) on delete cascade,
  page_number integer not null,
  content text not null
);

create index if not exists document_chunks_document_idx on document_chunks (document_id);
alter table documents enable row level security;
alter table document_chunks enable row level security;
notify pgrst, 'reload schema';
