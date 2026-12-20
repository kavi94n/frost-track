// Une vraie base PostgreSQL en mémoire, préparée comme Supabase. Ni Docker, ni Internet.
import { readdirSync, readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'

const PREPARATION = `
  create role anon nologin;
  create role authenticated nologin;
  create schema extensions;
  grant usage on schema extensions to anon, authenticated;
  create schema auth;
  grant usage on schema auth to anon, authenticated;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('test.utilisateur', true), '')::uuid $$;
  -- Comme Supabase : tout est ouvert par défaut dans public.
  grant usage on schema public to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;
  create publication supabase_realtime;
`

export const CHEF = '00000000-0000-0000-0000-000000000001'
export const DIRECTRICE = '00000000-0000-0000-0000-000000000002'
export const RESPONSABLE = '00000000-0000-0000-0000-000000000004'
export const SANS_PROFIL = '00000000-0000-0000-0000-000000000003'
export const TECHNICIEN = '00000000-0000-0000-0000-000000000005'

export async function creerBase() {
  const db = await PGlite.create()
  await db.exec(PREPARATION)
  // Toutes les migrations, dans l'ordre, comme sur Supabase.
  for (const fichier of readdirSync('supabase/migrations').sort()) {
    await db.exec(readFileSync(`supabase/migrations/${fichier}`, 'utf8'))
  }
  await db.exec(`
    insert into auth.users values ('${CHEF}'), ('${RESPONSABLE}'), ('${DIRECTRICE}'), ('${SANS_PROFIL}'), ('${TECHNICIEN}');
    insert into public.profiles values
      ('${CHEF}', 'Nadia Robert', 'chef'),
      ('${RESPONSABLE}', 'Marc Dubois', 'responsable'),
      ('${DIRECTRICE}', 'Claire Morel', 'directrice'),
      ('${TECHNICIEN}', 'Yanis Leroy', 'technicien');
  `)

  /** Administrateur : tous les droits, comme l'éditeur SQL de Supabase. */
  const admin = async <T>(sql: string, valeurs: unknown[] = []) =>
    (await db.query<T>(sql, valeurs)).rows

  /** Exécute une requête comme l'application : sans compte (null) ou connecté. */
  async function comme<T>(utilisateur: string | null, sql: string, valeurs: unknown[] = []) {
    await db.exec(
      `set test.utilisateur = '${utilisateur ?? ''}'; set role ${utilisateur ? 'authenticated' : 'anon'};`,
    )
    try {
      return (await db.query<T>(sql, valeurs)).rows
    } finally {
      await db.exec(`reset role; set test.utilisateur = '';`)
    }
  }
  return { admin, comme }
}
