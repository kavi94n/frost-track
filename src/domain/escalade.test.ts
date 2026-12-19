import { describe, expect, it } from 'vitest'
import { escalade, estAlertePour, formaterDuree } from './escalade'

const cree = '2026-12-19T08:00:00Z'
const a = (heure: string) => new Date(`2026-12-19T${heure}:00Z`)

describe('escalade', () => {
  it('laisse le temps au chef d’équipe', () => {
    expect(escalade({ gravite: 'normale', statut: 'nouveau', cree_le: cree }, a('11:59'))).toEqual({
      niveau: 'chef',
      echeance: a('12:00'),
      retard: 0,
    })
  })

  it('alerte le responsable après le délai du chef', () => {
    expect(escalade({ gravite: 'normale', statut: 'en_cours', cree_le: cree }, a('12:30'))).toEqual({
      niveau: 'responsable',
      echeance: a('16:00'),
      retard: 30,
    })
  })

  it('alerte la directrice si le responsable n’a pas résolu', () => {
    const e = escalade({ gravite: 'normale', statut: 'en_cours', cree_le: cree }, a('16:00'))
    expect(e).toEqual({ niveau: 'directrice', echeance: null, retard: 240 })
  })

  it('va plus vite pour une anomalie critique', () => {
    expect(escalade({ gravite: 'critique', statut: 'nouveau', cree_le: cree }, a('09:01'))?.niveau).toBe('responsable')
    expect(escalade({ gravite: 'critique', statut: 'nouveau', cree_le: cree }, a('10:00'))?.niveau).toBe('directrice')
  })

  it('arrête tout quand l’anomalie est résolue', () => {
    expect(escalade({ gravite: 'critique', statut: 'resolu', cree_le: cree }, a('20:00'))).toBeNull()
  })
})

describe('estAlertePour', () => {
  const auResponsable = { niveau: 'responsable' as const, echeance: a('16:00'), retard: 30 }
  const aLaDirectrice = { niveau: 'directrice' as const, echeance: null, retard: 240 }

  it('ne montre rien à la directrice tant que le responsable a encore le temps', () => {
    expect(estAlertePour('directrice', auResponsable)).toBe(false)
    expect(estAlertePour('responsable', auResponsable)).toBe(true)
  })

  it('montre les alertes remontées à la directrice', () => {
    expect(estAlertePour('directrice', aLaDirectrice)).toBe(true)
  })

  it('ignore ce qui est dans les temps', () => {
    expect(estAlertePour('chef', null)).toBe(false)
    expect(estAlertePour('chef', { niveau: 'chef', echeance: a('12:00'), retard: 0 })).toBe(false)
  })
})

it('formate les durées', () => {
  expect([formaterDuree(45), formaterDuree(60), formaterDuree(135)]).toEqual(['45 min', '1 h', '2 h 15'])
})
