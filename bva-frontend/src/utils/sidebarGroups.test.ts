import { describe, expect, it } from 'vitest'
import { groupTabs } from './sidebarGroups'

describe('groupTabs', () => {
  it('junta las secciones seguidas del mismo grupo y respeta el orden', () => {
    const groups = groupTabs([
      { id: 'a', label: 'A', group: 'Inicio' },
      { id: 'b', label: 'B', group: 'Clientes' },
      { id: 'c', label: 'C', group: 'Clientes' },
      { id: 'd', label: 'D' },
    ])
    expect(groups.map((g) => [g.group, g.items.map((t) => t.id)])).toEqual([
      ['Inicio', ['a']],
      ['Clientes', ['b', 'c']],
      [undefined, ['d']],
    ])
  })
  it('sin secciones no hay grupos', () => {
    expect(groupTabs([])).toEqual([])
  })
})
