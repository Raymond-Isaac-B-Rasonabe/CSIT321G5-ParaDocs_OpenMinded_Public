function Check() {
  return (
    <svg viewBox="0 0 16 16" className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true">
      <path
        d="M3 8.5l3.2 3L13 4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export default function BrandPanel({
  headline = 'See how every student is really doing.',
  subline = 'Scores, progress, and support in one calm place.',
  points = [],
  activeDot = 0,
}) {
  return (
    <section className="flex flex-col justify-between bg-navy px-8 py-8 text-white md:px-10 md:py-10">
      <h1 className="text-2xl font-bold tracking-tight md:text-[28px]">
        OpenMinded
      </h1>

      <div className="hidden md:block">
        <p className="max-w-xs text-[32px] leading-[1.15] font-bold tracking-tight">
          {headline}
        </p>

        {points.length > 0 ? (
          <ul className="mt-6 space-y-2.5 text-sm font-medium">
            {points.map((p) => (
              <li key={p} className="flex items-start gap-2">
                <Check />
                {p}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-5 text-sm text-lavender">{subline}</p>
        )}
      </div>

      <div className="hidden gap-2 md:flex" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={`h-2 rounded-full ${
              i === activeDot ? 'w-12 bg-iris' : 'w-5 bg-lavender/80'
            }`}
          />
        ))}
      </div>
    </section>
  )
}