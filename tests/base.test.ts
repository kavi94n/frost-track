import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { CHEF, creerBase, DIRECTRICE, RESPONSABLE, SANS_PROFIL, TECHNICIEN } from './base-locale.ts'

let base: Awaited<ReturnType<typeof creerBase>>

beforeEach(async () => {
  base = await creerBase()
  await base.admin(`select prive.creer_salarie('s001', 'Alex Martin', 'K7P4QX')`)
})

async function signaler(code = 'K7P4QX', titre = 'Palette cassée') {
  const [ligne] = await base.comme<{ numero: number | null }>(
    null,
    `select public.signaler($1, $2, 'Planche cassée', 'CH-3', 'critique') as numero`,
    [code, titre],
  )
  return ligne.numero
}
const compter = async (table: string) =>
  (await base.admin<{ n: number }>(`select count(*)::int as n from ${table}`))[0].n
const idSalarie = async () =>
  (await base.admin<{ id: string }>('select id from public.salaries'))[0].id

describe('signaler avec le matricule secret', () => {
  it('accepte le code et remplit tout seul le nom, le statut et l’historique', async () => {
    expect(await signaler()).toBe(1)
    const [a] = await base.admin(
      'select s.nom, a.statut, a.gravite from public.anomalies a join public.salaries s on s.id = a.salarie_id',
    )
    expect(a).toEqual({ nom: 'Alex Martin', statut: 'nouveau', gravite: 'critique' })
    expect(await compter('public.historique')).toBe(1)
  })

  it('accepte un code en minuscules, avec des espaces ou un tiret', async () => {
    expect(await signaler(' k7p-4qx ')).toBe(1)
  })

  it('refuse le matricule seul, un code faux, vide ou inactif', async () => {
    expect(await signaler('S001')).toBeNull()
    expect(await signaler('K7P4QY')).toBeNull()
    expect(await signaler('')).toBeNull()
    await base.admin('update public.salaries set actif = false')
    expect(await signaler()).toBeNull()
    expect(await compter('public.anomalies')).toBe(0)
  })

  it('refuse un titre vide', async () => {
    await expect(signaler('K7P4QX', '   ')).rejects.toThrow()
  })

  it('bloque au-delà de 10 signalements en une heure', async () => {
    for (let i = 0; i < 10; i++) expect(await signaler()).not.toBeNull()
    await expect(signaler()).rejects.toThrow(/Trop de signalements/)
  })
})

describe('emplacement', () => {
  it('garde l’adresse de l’emplacement, en majuscules, ou rien si elle est vide', async () => {
    await base.comme(null, `select public.signaler('K7P4QX', 'Palette couchée', 'Penchée', 'CH-4', 'critique', ' 12-03-b ')`)
    await base.comme(null, `select public.signaler('K7P4QX', 'Chariot', 'Batterie', 'CH-3', 'normale', '  ')`)
    const lignes = await base.admin<{ emplacement: string | null }>('select emplacement from public.anomalies order by id')
    expect(lignes.map((l) => l.emplacement)).toEqual(['12-03-B', null])
  })
})

describe('technicien', () => {
  beforeEach(async () => {
    // n° 1 : palette (pas pour lui) ; n° 2 : palettier bloqué (pour lui).
    await base.comme(null, `select public.signaler('K7P4QX', 'Palette cassée', 'Planche', 'CH-1', 'normale')`)
    await base.comme(null, `select public.signaler('K7P4QX', 'Palettier / rack', 'Palettier bloqué, ne bouge plus', 'CH-3', 'critique', null, true)`)
  })

  it('voit seulement les signalements liés aux palettiers', async () => {
    expect(await base.comme(TECHNICIEN, 'select id from public.anomalies')).toEqual([{ id: 2 }])
    const hist = await base.comme<{ anomalie_id: number }>(TECHNICIEN, 'select anomalie_id from public.historique')
    expect(hist.map((h) => h.anomalie_id)).toEqual([2])
  })

  it('change le statut d’une panne, pas celui des autres anomalies', async () => {
    await base.comme(TECHNICIEN, `update public.anomalies set statut = 'resolu'`)
    const lignes = await base.admin<{ id: number; statut: string }>('select id, statut from public.anomalies order by id')
    expect(lignes).toEqual([{ id: 1, statut: 'nouveau' }, { id: 2, statut: 'resolu' }])
  })

  it('ne signale pas avec son compte', async () => {
    await expect(
      base.comme(TECHNICIEN, `insert into public.anomalies (titre, description, zone) values ('X', 'Y', 'CH-1')`),
    ).rejects.toThrow()
  })

  it('la hiérarchie voit aussi les pannes', async () => {
    expect(await base.comme(CHEF, 'select count(*)::int as n from public.anomalies')).toEqual([{ n: 2 }])
  })
})

describe('codes secrets', () => {
  it('tire un code de 6 caractères au hasard et l’ancien ne marche plus', async () => {
    const [{ code }] = await base.admin<{ code: string }>(`select prive.nouveau_code('S001') as code`)
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/)
    expect(await signaler()).toBeNull()
    expect(await signaler(code)).toBe(1)
  })

  it('ne garde jamais le code en clair et le cache à la hiérarchie', async () => {
    const lignes = await base.admin<Record<string, unknown>>('select * from public.salaries')
    expect(JSON.stringify(lignes)).not.toContain('K7P4QX')
    await expect(base.comme(CHEF, 'select code_hash from public.salaries')).rejects.toThrow(/permission denied/)
    await expect(base.comme(null, `select prive.nouveau_code('S001')`)).rejects.toThrow(/permission denied/)
  })

  it('refuse un code trop court', async () => {
    await expect(base.admin(`select prive.nouveau_code('S001', 'AB12')`)).rejects.toThrow(/6 à 12/)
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
