import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { CHEF, creerBase, DIRECTRICE, RESPONSABLE, SANS_PROFIL } from './base-locale.ts'

let base: Awaited<ReturnType<typeof creerBase>>

beforeEach(async () => {
  base = await creerBase()
  await base.admin(`select prive.creer_salarie('s001', 'Alex Martin')`)
})

async function signaler(matricule = 'S001', titre = 'Palette cassée') {
  const [ligne] = await base.comme<{ numero: number | null }>(
    null,
    `select public.signaler($1, $2, 'Planche cassée', 'CH-3', 'critique') as numero`,
    [matricule, titre],
  )
  return ligne.numero
}
const compter = async (table: string) =>
  (await base.admin<{ n: number }>(`select count(*)::int as n from ${table}`))[0].n
const idSalarie = async () =>
  (await base.admin<{ id: string }>('select id from public.salaries'))[0].id

describe('signaler avec le matricule', () => {
  it('accepte le matricule et remplit tout seul le nom, le statut et l’historique', async () => {
    expect(await signaler()).toBe(1)
    const [a] = await base.admin(
      'select s.nom, a.statut, a.gravite from public.anomalies a join public.salaries s on s.id = a.salarie_id',
    )
    expect(a).toEqual({ nom: 'Alex Martin', statut: 'nouveau', gravite: 'critique' })
    expect(await compter('public.historique')).toBe(1)
  })

  it('accepte un matricule en minuscules ou avec des espaces', async () => {
    expect(await signaler(' s001 ')).toBe(1)
  })

  it('refuse un matricule inconnu, vide ou inactif', async () => {
    expect(await signaler('S999')).toBeNull()
    expect(await signaler('')).toBeNull()
    await base.admin('update public.salaries set actif = false')
    expect(await signaler()).toBeNull()
    expect(await compter('public.anomalies')).toBe(0)
  })

  it('refuse un titre vide', async () => {
    await expect(signaler('S001', '   ')).rejects.toThrow()
  })

  it('bloque au-delà de 10 signalements en une heure', async () => {
    for (let i = 0; i < 10; i++) expect(await signaler()).not.toBeNull()
    await expect(signaler()).rejects.toThrow(/Trop de signalements/)
  })
})

describe('droits', () => {
  beforeEach(async () => void (await signaler()))
  const TABLES = ['profiles', 'anomalies', 'historique', 'salaries']
  const HIERARCHIE = [CHEF, RESPONSABLE, DIRECTRICE]

  it('sans compte : ne lit aucune table, même pas la liste des salariés', async () => {
    for (const table of TABLES) {
      await expect(base.comme(null, `select id from public.${table}`)).rejects.toThrow(
        /permission denied/,
      )
    }
  })

  it('compte sans profil : ne voit rien', async () => {
    for (const table of TABLES) {
      expect(await base.comme(SANS_PROFIL, `select id from public.${table}`)).toEqual([])
    }
  })

  it('chef, responsable et directrice : voient tout, avec le nom du salarié', async () => {
    for (const qui of HIERARCHIE) {
      const lignes = await base.comme(
        qui,
        'select s.nom from public.anomalies a join public.salaries s on s.id = a.salarie_id',
      )
      expect(lignes).toEqual([{ nom: 'Alex Martin' }])
    }
  })

  it('chef et responsable : changent le statut, et l’historique note qui et quoi', async () => {
    for (const [qui, statut] of [[CHEF, 'en_cours'], [RESPONSABLE, 'resolu']] as const) {
      await base.comme(qui, `update public.anomalies set statut = $1`, [statut])
      const [h] = await base.admin(
        'select nouveau_statut, auteur from public.historique order by id desc limit 1',
      )
      expect(h).toEqual({ nouveau_statut: statut, auteur: qui })
    }
    const [a] = await base.admin<{ resolu_le: Date }>('select resolu_le from public.anomalies')
    expect(a.resolu_le).not.toBeNull()
  })

  it('chef et responsable : signalent avec leur compte, sans se faire passer pour un autre', async () => {
    const colonnes = `(titre, description, zone, gravite`
    for (const qui of [CHEF, RESPONSABLE]) {
      await base.comme(qui, `insert into public.anomalies ${colonnes}) values ('T', 'D', 'CH-1', 'normale')`)
      const [a] = await base.admin('select profil_id, salarie_id from public.anomalies order by id desc')
      expect(a).toEqual({ profil_id: qui, salarie_id: null })
      await expect(
        base.comme(
          qui,
          `insert into public.anomalies ${colonnes}, salarie_id) values ('T', 'D', 'CH-1', 'normale', $1)`,
          [await idSalarie()],
        ),
      ).rejects.toThrow()
    }
  })

  it('directrice : lecture seule', async () => {
    await base.comme(DIRECTRICE, `update public.anomalies set statut = 'resolu'`)
    const [a] = await base.admin('select statut from public.anomalies')
    expect(a).toEqual({ statut: 'nouveau' })
    await expect(
      base.comme(
        DIRECTRICE,
        `insert into public.anomalies (titre, description, zone, gravite) values ('T', 'D', 'CH-1', 'normale')`,
      ),
    ).rejects.toThrow()
  })

  it('personne ne supprime, ne réécrit le texte ou ne touche à l’historique', async () => {
    for (const qui of [null, ...HIERARCHIE]) {
      for (const sql of [
        'delete from public.anomalies',
        `update public.anomalies set titre = 'x'`,
        'delete from public.historique',
        `insert into public.historique (anomalie_id, nouveau_statut) values (1, 'resolu')`,
        `update public.profiles set role = 'chef'`,
        'update public.salaries set actif = false',
        `select prive.creer_salarie('S777', 'X')`,
      ]) {
        await expect(base.comme(qui, sql), `${qui} : ${sql}`).rejects.toThrow(/permission denied/)
      }
    }
  })

  it('RLS est activée sur toutes les tables', async () => {
    const ouvertes = await base.admin(
      `select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`,
    )
    expect(ouvertes).toEqual([])
  })
})

it('les données de départ créent trois salariés', async () => {
  await base.admin('delete from public.salaries')
  await base.admin(readFileSync('supabase/seed.sql', 'utf8'))
  expect(await compter('public.salaries')).toBe(3)
})
