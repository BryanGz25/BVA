import { useState } from 'react'
import { DEMO_BLOCKS, DEMO_TENANTS, type DemoTenant, type ModuleKey } from '../config/adminDemo'

/** Estado del panel: pestaña activa, módulos por empresa y bloqueos liberados. */
export function useAdminPanel() {
  const [tab, setTab] = useState('overview')
  const [tenants, setTenants] = useState<DemoTenant[]>(DEMO_TENANTS)
  const [released, setReleased] = useState<number[]>([])

  const toggleModule = (tenantId: number, key: ModuleKey) =>
    setTenants((list) =>
      list.map((t) =>
        t.id !== tenantId
          ? t
          : { ...t, modules: t.modules.includes(key) ? t.modules.filter((m) => m !== key) : [...t.modules, key] },
      ),
    )

  const release = (id: number) => setReleased((list) => [...list, id])
  const blocks = DEMO_BLOCKS.filter((b) => !released.includes(b.id))

  return { tab, setTab, tenants, toggleModule, blocks, release }
}
