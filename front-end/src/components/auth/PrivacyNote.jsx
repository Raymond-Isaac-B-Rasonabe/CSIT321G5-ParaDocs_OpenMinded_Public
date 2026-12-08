import { useEffect, useRef, useState } from 'react'

export default function PrivacyNote() {
  const [isOpen, setIsOpen] = useState(false)
  const [isAcknowledged, setIsAcknowledged] = useState(true)
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isOpen && !dialog.open) dialog.showModal()
    if (!isOpen && dialog.open) dialog.close()
  }, [isOpen])

  return (
    <div className="flex items-start gap-2 text-xs leading-snug text-muted">
      <input
        type="checkbox"
        checked={isAcknowledged}
        onChange={(event) => setIsAcknowledged(event.target.checked)}
        aria-label="Acknowledge the privacy notice"
        className="mt-0.5 h-4 w-4 shrink-0 accent-iris focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-iris"
      />
      <div>
        <p>
          By logging in, you agree that OpenMinded records your scores and login
          activity, in line with the Data Privacy Act.
        </p>
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="mt-1 font-semibold text-link underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-iris"
          aria-haspopup="dialog"
        >
          View privacy notice
        </button>
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby="privacy-notice-title"
        onClose={() => setIsOpen(false)}
        className="m-auto w-[min(90vw,24rem)] rounded-xl bg-white p-0 text-ink shadow-xl backdrop:bg-black/40"
      >
        <div className="p-5">
          <div className="flex items-start justify-between gap-4">
            <h2
              id="privacy-notice-title"
              className="text-lg font-semibold text-navy"
            >
              Privacy notice
            </h2>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="rounded px-2 py-1 text-sm text-muted hover:bg-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-iris"
              aria-label="Close privacy notice"
              autoFocus
            >
              Close
            </button>
          </div>

          <p className="mt-3 text-sm leading-relaxed">
            OpenMinded records your scores and login activity. This information
            is handled in line with the Data Privacy Act.
          </p>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            This notice covers the information described above. For additional
            details about how your information is handled, please contact your
            school administrator.
          </p>
          <label className="mt-4 flex items-start gap-2.5 text-sm leading-snug text-navy">
            <input
              type="checkbox"
              checked={isAcknowledged}
              onChange={(event) => setIsAcknowledged(event.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-iris focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-iris"
            />
            <span>I acknowledge this privacy notice.</span>
          </label>
        </div>
      </dialog>
    </div>
  )
}