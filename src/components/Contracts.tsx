'use client'

import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, PenLine, Plus, Printer, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { api, type Contract, type ContractType, type Project, type SplitContributor } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { useRequiredStudio } from '@/context/StudioContext'
import { useI18n } from '@/lib/i18n'
import { formatDateTime } from '@/lib/format'
import { Badge, Button, ConfirmButton, ErrorState, Field, Input, Modal, Select, Textarea, errorMessage } from './ui'
import { ShareWhatsApp } from './ShareWhatsApp'
import { SignaturePad } from './SignaturePad'

const TYPES: Record<ContractType, string> = {
  SONGWRITING_AND_MASTER_SPLIT: 'Songwriting and master split',
  MASTER_ROYALTY_AGREEMENT: 'Producer royalty agreement',
  WORK_FOR_HIRE: 'Session musician / work for hire',
}

/** Split sheets of a project: the team manages them, clients read and sign. */
export function Contracts({ project }: { project: Project }) {
  const { can } = useAuth()
  const { t } = useI18n()
  const write = can('projects.write')
  const q = useQuery({ queryKey: ['contracts', project.id], queryFn: () => api.contracts.list(project.id) })
  const [openId, setOpenId] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const open = q.data?.find((c) => c.id === openId)

  // Clients only see the section once there is something in it.
  if (!write && !q.data?.length) return null

  return (
    <section>
      <div className="flex justify-between items-center mb-3">
        <h2 className="font-headline font-semibold">{t('contracts.title')}</h2>
        {write && <Button variant="glass" onClick={() => setCreating(true)}><Plus size={14} /> New split sheet</Button>}
      </div>
      {q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.data?.length === 0 ? (
        <p className="text-sm text-text-muted">Agree who owns what before release: list everyone on the song, their shares, and collect signatures.</p>
      ) : (
        <ul className="space-y-2">
          {q.data?.map((c) => {
            const signed = c.splits.filter((s) => s.signedAt).length
            return (
              <li key={c.id}>
                <button
                  onClick={() => setOpenId(c.id)}
                  className="w-full glass-card rounded-lg p-4 flex flex-wrap justify-between items-center gap-3 text-left hover:border-brand-cyan/40 transition-colors"
                >
                  <span>
                    <span className="block font-medium">{c.trackTitle}</span>
                    <span className="block text-xs text-text-muted mt-0.5">
                      {c.title} · {t('contracts.signedCount', { n: signed, total: c.splits.length })}
                    </span>
                  </span>
                  <Badge status={c.status} label={t(c.status === 'SIGNED' ? 'contracts.complete' : 'contracts.waiting')} />
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {open && <ContractView contract={open} onClose={() => setOpenId(null)} />}
      {creating && <ContractForm project={project} onClose={() => setCreating(false)} />}
    </section>
  )
}

function Signature({ src, name, at, note }: { src: string; name: string; at: string; note?: string }) {
  const studio = useRequiredStudio()
  const { locale } = useI18n()
  return (
    <div className="flex items-center gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element -- data URL drawn by the signer */}
      <img src={src} alt={`${name}’s signature`} className="h-12 w-32 rounded-md bg-white object-contain p-1 shrink-0" />
      <p className="text-xs text-text-muted">
        <span className="block text-text-primary">{name}</span>
        {formatDateTime(at, studio.timezone, locale)}
        {note && <span className="block">{note}</span>}
      </p>
    </div>
  )
}

function ContractView({ contract: c, onClose }: { contract: Contract; onClose: () => void }) {
  const studio = useRequiredStudio()
  const { user, isStaff, can } = useAuth()
  const { t } = useI18n()
  const qc = useQueryClient()
  const write = can('projects.write')
  /** Who is about to sign: a line on the sheet, or the studio itself. */
  const [signing, setSigning] = useState<SplitContributor | 'studio' | null>(null)
  const refresh = () => qc.invalidateQueries({ queryKey: ['contracts', c.projectId] })

  async function sign(signatureData: string) {
    try {
      await api.contracts.sign(c.id, {
        signatureData,
        contributorId: signing === 'studio' ? undefined : signing!.id,
      })
      toast.success(t('contracts.signedToast'))
      setSigning(null)
      await refresh()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={c.trackTitle}
      wide
      footer={
        <div className="flex flex-wrap items-center gap-2 w-full print:hidden">
          <ShareWhatsApp text={`${studio.name}: ${c.title} – ${c.trackTitle}`} path={`/portal/projects/${c.projectId}`} />
          <Button variant="glass" size="sm" onClick={() => window.print()}><Printer size={14} /> {t('contracts.print')}</Button>
          {write && c.status !== 'SIGNED' && (
            <ConfirmButton
              variant="quiet"
              size="sm"
              title="Delete split sheet"
              message="Signatures already collected on it are deleted too. This cannot be undone."
              confirmLabel="Delete"
              onConfirm={async () => {
                await api.contracts.remove(c.id)
                onClose()
                await refresh()
              }}
            >
              <Trash2 size={14} /> Delete
            </ConfirmButton>
          )}
        </div>
      }
    >
      <div>
        <p className="font-medium">{c.title}</p>
        <p className="text-sm text-text-muted">{TYPES[c.type] ?? c.type} · {studio.name}</p>
      </div>

      <ul className="divide-y divide-white/10 rounded-xl border border-white/10">
        {c.splits.map((s) => {
          const canSign = !s.signedAt && c.status !== 'SIGNED' && (s.isMe || write)
          return (
            <li key={s.id} className="p-4 space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <p>
                  <span className="font-medium">{s.name}</span>
                  <span className="text-sm text-text-muted"> · {s.role}</span>
                  {(s.proAffiliation || s.ipiNumber) && (
                    <span className="block text-xs text-text-muted">
                      {[s.proAffiliation, s.ipiNumber && `IPI ${s.ipiNumber}`].filter(Boolean).join(' · ')}
                    </span>
                  )}
                </p>
                <p className="text-sm font-mono">
                  {t('contracts.master')} {s.masterShare}% · {t('contracts.publishing')} {s.publishingShare}%
                </p>
              </div>
              {s.signedAt && s.signatureData ? (
                <Signature src={s.signatureData} name={s.name} at={s.signedAt} note={s.witnessedBy && t('contracts.inPerson', { name: s.witnessedBy })} />
              ) : canSign ? (
                <Button size="sm" variant={s.isMe ? 'primary' : 'glass'} onClick={() => setSigning(s)}>
                  <PenLine size={14} /> {s.isMe ? t('contracts.signMine') : `${s.name} signs here now`}
                </Button>
              ) : (
                <p className="text-xs text-text-muted">{t('contracts.notSigned')}</p>
              )}
            </li>
          )
        })}
        <li className="p-4 space-y-3">
          <p className="font-medium">{studio.name}</p>
          {c.staffSignature && c.staffSignedAt ? (
            <Signature src={c.staffSignature} name={c.staffSignerName ?? studio.name} at={c.staffSignedAt} />
          ) : write && c.status !== 'SIGNED' ? (
            <Button size="sm" variant="glass" onClick={() => setSigning('studio')}><PenLine size={14} /> Sign for the studio</Button>
          ) : (
            <p className="text-xs text-text-muted">{t('contracts.notSigned')}</p>
          )}
        </li>
      </ul>

      {signing && (
        <SignaturePad
          key={signing === 'studio' ? 'studio' : signing.id}
          signerName={signing === 'studio' ? (user?.name ?? '') : signing.name}
          onCancel={() => setSigning(null)}
          onSign={sign}
        />
      )}
      {c.status === 'SIGNED' && (
        <p className="text-sm text-emerald-300 flex items-center gap-2"><CheckCircle2 size={16} /> {t('contracts.locked')}</p>
      )}
      {c.terms && <p className="text-sm text-text-muted whitespace-pre-line">{c.terms}</p>}
      {isStaff && !c.splits.some((s) => s.email) && (
        <p className="text-xs text-outline">Nobody on this sheet has an email, so everyone signs at the studio.</p>
      )}
    </Modal>
  )
}

interface Line { key: number; name: string; email: string; role: string; master: string; publishing: string; pro: string; ipi: string }
let nextKey = 0
const line = (l: Partial<Line> = {}): Line => ({
  key: nextKey++, name: '', email: '', role: '', master: '', publishing: '', pro: '', ipi: '', ...l,
})

function ContractForm({ project, onClose }: { project: Project; onClose: () => void }) {
  const qc = useQueryClient()
  const client = useQuery({ queryKey: ['client', project.clientId], queryFn: () => api.clients.get(project.clientId) })
  const [title, setTitle] = useState('Split sheet')
  const [track, setTrack] = useState(project.title)
  const [type, setType] = useState<ContractType>('SONGWRITING_AND_MASTER_SPLIT')
  const [terms, setTerms] = useState('')
  const [edited, setLines] = useState<Line[] | null>(null)
  const [saving, setSaving] = useState(false)
  // Starts with the project's client; everything after that is typed in.
  const [first] = useState(() => line({ name: project.client?.name ?? '' }))
  const lines = edited ?? [{ ...first, email: client.data?.email ?? '' }]
  const set = (key: number, data: Partial<Line>) => setLines(lines.map((l) => (l.key === key ? { ...l, ...data } : l)))
  const sum = (f: 'master' | 'publishing') => Math.round(lines.reduce((n, l) => n + (Number(l[f]) || 0), 0) * 100) / 100
  const totals = { master: sum('master'), publishing: sum('publishing') }
  const balanced = totals.master === 100 && totals.publishing === 100

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      await api.contracts.create(project.id, {
        title: title.trim(),
        trackTitle: track.trim(),
        type,
        terms: terms.trim() || undefined,
        splits: lines.map((l) => ({
          name: l.name.trim(),
          email: l.email.trim() || undefined,
          role: l.role.trim(),
          masterShare: Number(l.master) || 0,
          publishingShare: Number(l.publishing) || 0,
          proAffiliation: l.pro.trim() || undefined,
          ipiNumber: l.ipi.trim() || undefined,
        })),
      })
      await qc.invalidateQueries({ queryKey: ['contracts', project.id] })
      toast.success('Split sheet ready to sign')
      onClose()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const total = (label: string, n: number) => (
    <span className={n === 100 ? 'text-emerald-300' : 'text-amber-300'}>
      {label} {n}%{n !== 100 && ` (${n < 100 ? `${Math.round((100 - n) * 100) / 100}% left` : 'over 100%'})`}
    </span>
  )

  return (
    <Modal
      open
      onClose={onClose}
      title="New split sheet"
      wide
      footer={
        <>
          <p className="text-xs font-mono mr-auto flex flex-wrap gap-x-4">{total('Master', totals.master)}{total('Publishing', totals.publishing)}</p>
          <Button variant="glass" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="contract-form" loading={saving} disabled={!balanced}>Create</Button>
        </>
      }
    >
      <form id="contract-form" className="space-y-4" onSubmit={submit}>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Song"><Input required maxLength={200} value={track} onChange={(e) => setTrack(e.target.value)} /></Field>
          <Field label="Document title"><Input required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
          <Field label="Kind">
            <Select value={type} onChange={(e) => setType(e.target.value as ContractType)}>
              {Object.entries(TYPES).map(([v, label]) => <option key={v} value={v}>{label}</option>)}
            </Select>
          </Field>
        </div>
        {lines.map((l) => (
          <fieldset key={l.key} className="rounded-xl border border-white/10 p-4 space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Name"><Input required value={l.name} onChange={(e) => set(l.key, { name: e.target.value })} /></Field>
              <Field label="Email" hint="Leave empty to sign at the studio"><Input type="email" value={l.email} onChange={(e) => set(l.key, { email: e.target.value })} /></Field>
              <Field label="Role" hint="Writer, producer, vocalist…"><Input required value={l.role} onChange={(e) => set(l.key, { role: e.target.value })} /></Field>
            </div>
            <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
              <Field label="Master %"><Input type="number" required min={0} max={100} step="0.01" value={l.master} onChange={(e) => set(l.key, { master: e.target.value })} /></Field>
              <Field label="Publishing %"><Input type="number" required min={0} max={100} step="0.01" value={l.publishing} onChange={(e) => set(l.key, { publishing: e.target.value })} /></Field>
              <Field label="Collecting society"><Input value={l.pro} onChange={(e) => set(l.key, { pro: e.target.value })} /></Field>
              <Field label="IPI number"><Input value={l.ipi} onChange={(e) => set(l.key, { ipi: e.target.value })} /></Field>
            </div>
            {lines.length > 1 && (
              <Button type="button" variant="quiet" size="sm" onClick={() => setLines(lines.filter((x) => x.key !== l.key))}><Trash2 size={14} /> Remove {l.name || 'person'}</Button>
            )}
          </fieldset>
        ))}
        <Button type="button" variant="glass" onClick={() => setLines([...lines, line()])}><Plus size={14} /> Add person</Button>
        <Field label="Terms" hint="Optional. Use wording your own lawyer has approved.">
          <Textarea rows={3} maxLength={20000} value={terms} onChange={(e) => setTerms(e.target.value)} />
        </Field>
      </form>
    </Modal>
  )
}
