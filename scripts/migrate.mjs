import { neon } from "@neondatabase/serverless";
import { readFileSync } from "node:fs";
const fromFile = () => { try { return readFileSync(".env.local", "utf8").match(/^DATABASE_URL="?([^"\n]+)"?/m)?.[1]; } catch { return undefined; } };
const url = process.env.DATABASE_URL ?? fromFile();
if (!url) throw new Error("DATABASE_URL is not set (env var or .env.local)");
const sql = neon(url);
const stmts = [
`create table if not exists categories(id serial primary key, name text not null, icon text not null default '📦', created_at timestamptz default now())`,
`create table if not exists suppliers(id serial primary key, name text not null, mobile text not null default '', email text not null default '', notes text not null default '', created_at timestamptz default now())`,
`create table if not exists items(id serial primary key, category_id int not null references categories(id) on delete cascade, name text not null, unit text not null default 'κιλό', note text not null default '', created_at timestamptz default now())`,
`create table if not exists offers(id serial primary key, item_id int not null references items(id) on delete cascade, supplier_id int not null references suppliers(id) on delete cascade, price numeric(10,2) not null default 0, days int[] not null default '{}', note text not null default '', is_main boolean not null default false, unique(item_id, supplier_id))`,
`create table if not exists cart(item_id int primary key references items(id) on delete cascade, qty numeric(10,2) not null default 1)`,
`create table if not exists audit_log(id bigserial primary key, at timestamptz not null default now(), actor text not null, action text not null, entity text, entity_id int, label text not null, changes jsonb not null default '[]')`,
`create index if not exists audit_log_entity on audit_log(entity, entity_id, at desc)`,
`create index if not exists audit_log_at on audit_log(at desc)`,
];
for (const s of stmts) await sql.query(s);
console.log("migrated");
