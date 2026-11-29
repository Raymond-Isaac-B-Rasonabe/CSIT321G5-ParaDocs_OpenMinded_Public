export default function PrivacyNote() {
  return (
    <p className="flex items-start gap-2 text-xs leading-snug text-muted">
      <svg
        viewBox="0 0 20 20"
        className="mt-0.5 h-4 w-4 shrink-0 text-lavender"
        aria-hidden="true"
      >
        <circle cx="10" cy="10" r="10" fill="currentColor" />
        <path
          d="M10 5.2l1.4 3 3.2.4-2.4 2.2.7 3.2L10 12.4 7.1 14l.7-3.2L5.4 8.6l3.2-.4z"
          fill="#fff"
        />
      </svg>
      <span>
        By logging in, you agree that OpenMinded records your scores and login
        activity, in line with the Data Privacy Act.
      </span>
    </p>
  )
}