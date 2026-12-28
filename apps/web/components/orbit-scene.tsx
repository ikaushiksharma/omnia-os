'use client'

import {
  CalendarDays,
  Clapperboard,
  ListTodo,
  type LucideIcon,
  Mail,
  NotebookPen,
  Repeat2,
  Timer
} from 'lucide-react'
import dynamic from 'next/dynamic'
import { type CSSProperties, useEffect, useState } from 'react'
import { BrandMark } from './brand-mark'

const AccentAurora = dynamic(() => import('./accent-aurora'), { ssr: false })

/** Each ring turns at its own pace, and its icons are spread evenly around it. */
const RINGS: { size: number; seconds: number; icons: LucideIcon[] }[] = [
  { size: 250, seconds: 70, icons: [ListTodo, Repeat2] },
  { size: 400, seconds: 110, icons: [NotebookPen, CalendarDays, Timer] },
  { size: 560, seconds: 160, icons: [Clapperboard, Mail] }
]

/** The logo at full size: one loop, with everything you track going around it. */
export function OrbitScene() {
  // The scene is hidden on small screens, so its canvas isn't loaded there either.
  const [wide, setWide] = useState(false)
  useEffect(() => setWide(matchMedia('(min-width: 1024px)').matches), [])

  return (
    <aside className="orbit-scene relative isolate hidden overflow-hidden rounded-3xl text-white lg:flex lg:flex-col lg:justify-end">
      <div className="absolute inset-0 -z-10 opacity-80 dark:opacity-55">
        {wide && <AccentAurora dark />}
      </div>
      <div className="absolute inset-0 flex items-center justify-center" aria-hidden>
        <BrandMark className="size-20 drop-shadow-2xl" />
        {RINGS.map(({ size, seconds, icons }) => (
          <div
            key={size}
            className="orbit-ring absolute rounded-full border border-white/15"
            style={{ width: size, height: size, '--turn': `${seconds}s` } as CSSProperties}
          >
            {icons.map((Icon, i) => {
              const angle = (360 / icons.length) * i + size / 7
              return (
                <span
                  key={Icon.displayName}
                  className="absolute top-1/2 left-1/2 -m-[22px] size-11"
                  style={{
                    transform: `rotate(${angle}deg) translateY(${-size / 2}px) rotate(${-angle}deg)`
                  }}
                >
                  <span className="orbit-body flex size-full items-center justify-center rounded-2xl border border-white/15 bg-[#161a2c]/90 shadow-lg">
                    <Icon className="size-5" />
                  </span>
                </span>
              )
            })}
          </div>
        ))}
      </div>
      <p className="max-w-[24ch] p-10 text-3xl leading-tight font-semibold tracking-tight text-balance">
        Everything you keep track of, in one place.
      </p>
    </aside>
  )
}
