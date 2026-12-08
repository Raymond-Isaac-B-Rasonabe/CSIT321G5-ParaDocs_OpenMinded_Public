const ROLES = [
  { id: 'student', label: 'Student' },
  { id: 'teacher', label: 'Teacher' },
]

export default function RoleTabs({ value, onChange, label = 'Log in as' }) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="grid grid-cols-2 overflow-hidden rounded-lg bg-mist"
    >
      {ROLES.map((r) => (
        <button
          key={r.id}
          type="button"
          role="tab"
          aria-selected={value === r.id}
          onClick={() => onChange(r.id)}
          className={`rounded-lg py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-iris ${
            value === r.id ? 'bg-iris text-white' : 'text-iris-dark'
          }`}
        >
          {r.label}
        </button>
      ))}
    </div>
  )
}