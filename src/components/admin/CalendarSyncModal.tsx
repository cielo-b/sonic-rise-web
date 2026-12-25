'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Calendar } from 'lucide-react'
import { api } from '@/lib/api'
import { CopyField, ErrorState, Field, Loading, Modal, Select } from '@/components/ui'

export function CalendarSyncModal({ open, onClose, engineers }: { open: boolean; onClose: () => void; engineers: { id: string; name: string }[] }) {
  const [engineerId, setEngineerId] = useState('')
  const link = useQuery({
    queryKey: ['calendar-link', engineerId],
    queryFn: () => api.bookings.calendarLink(engineerId || undefined),
    enabled: open,
  })
  const webcal = link.data?.replace(/^https?:/, 'webcal:')
  return (
    <Modal open={open} onClose={onClose} title="See bookings in your own calendar">
      <p className="text-sm text-text-muted">
        Subscribe once and bookings appear in your calendar app. The app decides how often it checks for changes; Google can take several hours.
      </p>
      {engineers.length > 0 && (
        <Field label="Which sessions">
          <Select value={engineerId} onChange={(e) => setEngineerId(e.target.value)}>
            <option value="">All sessions</option>
            {engineers.map((e) => <option key={e.id} value={e.id}>Only {e.name}</option>)}
          </Select>
        </Field>
      )}
      {link.isLoading ? (
        <Loading />
      ) : link.data && webcal ? (
        <>
          <div className="flex flex-wrap gap-2">
            <a href={webcal} className="btn-glass"><Calendar size={16} /> Apple Calendar or Outlook</a>
            <a href={`https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcal)}`} target="_blank" rel="noopener noreferrer" className="btn-glass">
              <Calendar size={16} /> Google Calendar
            </a>
          </div>
          <Field label="Or copy the link"><CopyField value={link.data} /></Field>
          <p className="text-xs text-outline">
            This link is private to you and shows client names and phone numbers, so don’t share it. Changing your password turns it off.
          </p>
        </>
      ) : (
        <ErrorState error={link.error} onRetry={() => link.refetch()} />
      )}
    </Modal>
  )
}
