'use client'

import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { streamChanges } from './api'

const BOOKING = ['bookings', 'booking', 'availability', 'today', 'reports', 'project']
const PROJECT = ['projects', 'project', 'deliverable', 'deliverable-stream', 'today']

/** Which cached lists to refresh when a kind of record changes (API path → query keys). */
const AFFECTED: Record<string, string[]> = {
  bookings: BOOKING,
  payments: [...BOOKING, 'payments', 'invoices', 'invoice', 'deliverable'],
  quotes: ['quotes', 'quote', 'invoices'],
  invoices: ['invoices', 'invoice', 'reports'],
  projects: PROJECT,
  deliverables: PROJECT,
  notes: ['project'],
  contracts: ['contracts'],
  clients: ['clients', 'client'],
  contact: ['inquiries', 'today'],
  inquiries: ['inquiries', 'today'],
  newsletter: ['subscribers'],
  rooms: ['rooms'],
  equipment: ['equipment'],
  packages: ['packages'],
  team: ['team', 'engineers'],
}

/**
 * Listens for changes over one connection shared by all open tabs. Browsers
 * allow only six connections per server over HTTP/1.1, so a connection per tab
 * would freeze the seventh. One tab holds the lock and tells the others; when
 * it closes, the next tab takes over.
 */
function listen(onChange: (resource: string) => void): () => void {
  if (!('locks' in navigator) || !('BroadcastChannel' in window)) return streamChanges(onChange)
  const channel = new BroadcastChannel('sr-live')
  channel.onmessage = (e: MessageEvent<string>) => onChange(e.data)
  const closed = new AbortController()
  navigator.locks
    .request('sr-live', { signal: closed.signal }, () => {
      const stop = streamChanges((resource) => {
        onChange(resource)
        channel.postMessage(resource)
      })
      return new Promise<void>((release) => {
        closed.signal.addEventListener('abort', () => {
          stop()
          release()
        })
      })
    })
    .catch(() => undefined) // closed while waiting for its turn
  return () => {
    closed.abort()
    channel.close()
  }
}

/** Keeps open dashboards current while colleagues and clients make changes. */
export function useLiveSync(enabled: boolean) {
  const qc = useQueryClient()
  useEffect(() => {
    if (!enabled) return
    const start = () =>
      listen((resource) => {
        for (const key of AFFECTED[resource] ?? []) void qc.invalidateQueries({ queryKey: [key] })
      })
    let stop = start()
    // A page kept for the back button must not hold the shared connection.
    const hide = () => stop()
    const show = (e: PageTransitionEvent) => {
      if (!e.persisted) return
      stop = start()
      void qc.invalidateQueries()
    }
    window.addEventListener('pagehide', hide)
    window.addEventListener('pageshow', show)
    return () => {
      window.removeEventListener('pagehide', hide)
      window.removeEventListener('pageshow', show)
      stop()
    }
  }, [qc, enabled])
}
