import * as L from '../app/life'
import { deleteNotebook, listNotebooks, putNotebook, type Notebook } from './store'

export type Backup = { app: 'pandastudy-notes'; version: 1; exported: number; life: L.Life; notebooks: Notebook[] }
export type Snapshot = { life: L.Life; notebooks: Notebook[] }

export async function makeBackup(life: L.Life): Promise<Backup> {
  return { app: 'pandastudy-notes', version: 1, exported: Date.now(), life, notebooks: await listNotebooks() }
}

export function backupFile(b: Backup): File {
  return new File([JSON.stringify(b)], `pandastudy-notes-${L.dayKey(Date.now())}.json`, { type: 'application/json' })
}

export function parseBackup(text: string): Backup {
  const o = JSON.parse(text)
  if (o?.app !== 'pandastudy-notes' || !Array.isArray(o?.notebooks) || !Array.isArray(o?.life?.sessions)) {
    throw new Error('That file is not a pandaStudy Notes backup.')
  }
  for (const nb of o.notebooks) {
    if (!nb?.id || !Array.isArray(nb?.pages)) throw new Error('Backup has a damaged notebook.')
  }
  return o as Backup
}

export async function snapshotCurrent(life: L.Life): Promise<Snapshot> {
  return { life, notebooks: await listNotebooks() }
}

// Full replace: the backup becomes the device's state.
export async function applySnapshot(s: Snapshot): Promise<void> {
  const existing = await listNotebooks()
  const keep = new Set(s.notebooks.map((n) => n.id))
  for (const nb of existing) if (!keep.has(nb.id)) await deleteNotebook(nb.id)
  for (const nb of s.notebooks) await putNotebook(nb)
  L.saveLife(s.life)
}