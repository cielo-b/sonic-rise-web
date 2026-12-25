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

/** Keeps open dashboards current while colleagues and clients make changes. */
export function useLiveSync(enabled: boolean) {
  const qc = useQueryClient()
  useEffect(() => {
    if (!enabled) return
    return streamChanges((resource) => {
      for (const key of AFFECTED[resource] ?? []) void qc.invalidateQueries({ queryKey: [key] })
    })
  }, [qc, enabled])
}
