import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useT } from '../../../lib/i18n'
import api from '../../../services/api'
import { useAppDispatch, useAppSelector } from '../../../store/hooks'
import { selectTenant, setTenant } from '../../../store/slices/authSlice'
import { gradient } from './theme'

/** First thing after signup: the business's real name.
 *
 *  Signup only knows the email, so the business was created as «Yegavi8885»
 *  and the public page greeted visitors with that. Saving also moves the
 *  public link to match the name (`/p/cafe-aurora`), since nothing has been
 *  shared yet. */
export function BusinessNameDialog({ onDone }: { onDone: () => void }) {
  const dispatch = useAppDispatch()
  const tenant = useAppSelector(selectTenant)
  const t = useT()
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => inputRef.current?.focus(), [])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const value = name.trim()
    if (!value || !tenant) return
    setBusy(true)
    setError(null)
    const response = await api.nameBusiness(tenant.id, value)
    setBusy(false)
    if (response.error || !response.data) {
      setError(t('nameBusiness.error'))
      return
    }
    dispatch(setTenant(response.data))
    onDone()
  }

  return (
    <div className="dash fixed inset-0 z-[100] flex items-center justify-center bg-[rgba(4,2,12,0.72)] p-4 font-sans">
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="business-name-title"
        onSubmit={submit}
        className="flex w-full max-w-[400px] flex-col gap-5 rounded-2xl border border-[var(--dash-border)] bg-[var(--dash-surface)] p-6 shadow-[0_24px_60px_-12px_rgba(4,2,12,0.7)]"
      >
        <div className="flex flex-col gap-2">
          <h2
            id="business-name-title"
            className="text-xl font-extrabold text-[var(--dash-text)]"
          >
            {t('nameBusiness.title')}
          </h2>
          <p className="text-sm text-[var(--dash-text2)]">
            {t('nameBusiness.body')}
          </p>
        </div>
        <label className="flex flex-col gap-2">
          <span className="text-[13px] font-bold text-[var(--dash-text)]">
            {t('nameBusiness.label')}
          </span>
          <input
            ref={inputRef}
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={120}
            placeholder={t('nameBusiness.placeholder')}
            className="h-11 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-bg)] px-3 text-sm text-[var(--dash-text)] outline-none focus:border-[var(--tone-violet-fg)]"
          />
        </label>
        {error && (
          <p role="alert" className="text-[13px] text-red-400">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy || !name.trim()}
          className={`flex h-11 items-center justify-center rounded-xl px-4 text-sm font-bold text-white disabled:opacity-60 ${gradient}`}
        >
          {busy ? t('nameBusiness.saving') : t('nameBusiness.save')}
        </button>
      </form>
    </div>
  )
}

export default BusinessNameDialog
