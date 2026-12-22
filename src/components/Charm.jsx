import React from 'react'

// Tılsım çinileri: 64'lük, kobalt konturlu, düz boyalı İznik motifleri.
const C = '#1b3b8b', T = '#19a7a0', R = '#e2452f', Y = '#f2b84b', W = '#f6f8f3', L = '#8fd6d0'
const s = { stroke: C, strokeWidth: 2.4, strokeLinejoin: 'round', strokeLinecap: 'round' }
const spin = (n, f) => Array.from({ length: n }, (_, i) => <g key={i} transform={`rotate(${(360 / n) * i} 32 32)`}>{f(i)}</g>)

const ART = {
  nar: <>
    <path d="M32 19c-4 0-16 3-16 18s10 17 16 17 16-2 16-17-12-18-16-18Z" fill={R} {...s} />
    <path d="M26 19 24 9l5 4 3-6 3 6 5-4-2 10c-3-1.500-9-1.500-12 0Z" fill={Y} {...s} />
    <path d="M23 36c5-7 13-7 18 0-1 8-5 12-9 12s-8-4-9-12Z" fill={W} {...s} />
    {[[28, 38], [33, 36], [37, 39], [30, 43], [35, 43]].map(([x, y]) => <circle key={x + y} cx={x} cy={y} r="1.900" fill={R} />)}
    <path d="M14 27c-5 1-8 5-8 10 5 0 9-3 10-7M50 27c5 1 8 5 8 10-5 0-9-3-10-7" fill={T} {...s} />
  </>,
  ayaz: <>
    {spin(6, () => <path d="M32 32V8M32 16l-5-5M32 16l5-5M32 23l-5-4.500M32 23l5-4.500" fill="none" stroke={C} strokeWidth="3.200" strokeLinecap="round" />)}
    {spin(6, () => <path d="M44 25.100 47 19l4 4.500-5.500 2.500Z" fill={L} {...s} strokeWidth="1.800" />)}
    <path d="m32 25 6 3.500v7L32 39l-6-3.500v-7Z" fill={T} {...s} />
  </>,
  cift: <>
    {[-1, 1].map((k) => <g key={k} transform={`translate(${32 + k * 9} 32) rotate(${k * 8})`}>
      <path d="M0 24V-14" fill="none" {...s} strokeWidth="3.400" />
      <path d="M0-27 7-13H-7Z" fill={k > 0 ? T : R} {...s} />
      <path d="M0 14l7 6v8l-7-6-7 6v-8Z" fill={k > 0 ? R : T} {...s} />
    </g>)}
  </>,
  karayel: <>
    <path d="M6 24h31c9 0 10-13 1-13-6 0-7 7-2 8" fill="none" stroke={C} strokeWidth="3.600" strokeLinecap="round" />
    <path d="M10 34h39c11 0 11 15 1 15-7 0-8-8-2-9" fill="none" stroke={T} strokeWidth="4.400" strokeLinecap="round" />
    <path d="M6 44h22c8 0 8 11 0 11-5 0-6-5-2-7" fill="none" stroke={C} strokeWidth="3.600" strokeLinecap="round" />
    <path d="M44 20c4-5 9-6 14-4-2 5-7 8-13 7Z" fill={R} {...s} />
  </>,
  kalkan: <>
    <circle cx="32" cy="32" r="24" fill={T} {...s} />
    <circle cx="32" cy="32" r="17.500" fill={W} {...s} />
    {spin(8, () => <path d="M32 32 28 20l4-5 4 5Z" fill={R} {...s} strokeWidth="1.800" />)}
    <circle cx="32" cy="32" r="5" fill={Y} {...s} />
    {spin(12, () => <circle cx="32" cy="11.200" r="1.300" fill={W} />)}
  </>,
  kartal: <>
    <path d="M32 24c-5-8-15-12-25-10 0 5 2 8 5 10-2 0-4 0-5-1 1 6 5 9 9 9-1 1-3 2-5 1 3 6 9 8 14 6l7 8Z" fill={C} {...s} />
    <path d="M32 24c5-8 15-12 25-10 0 5-2 8-5 10 2 0 4 0 5-1-1 6-5 9-9 9 1 1 3 2 5 1-3 6-9 8-14 6l-7 8Z" fill={C} {...s} />
    <path d="M32 13c5 0 7 4 6 8 3 9 0 18-6 24-6-6-9-15-6-24-1-4 1-8 6-8Z" fill={T} {...s} />
    <path d="M32 45v12M26 43l-5 12M38 43l5 12" fill="none" {...s} strokeWidth="3" />
    <circle cx="29" cy="19" r="1.500" fill={W} /><circle cx="35" cy="19" r="1.500" fill={W} /><path d="m30 23 2 4 2-4Z" fill={Y} {...s} strokeWidth="1.600" />
  </>,
  demren: <>
    <path d="M32 5 48 33c-5 1-8 3-10 6l-1 5H27l-1-5c-2-3-5-5-10-6Z" fill={L} {...s} />
    <path d="M32 5v34" fill="none" {...s} strokeWidth="1.800" />
    <path d="M32 5 48 33c-5 1-8 3-10 6l-6 0Z" fill={T} opacity=".55" />
    <path d="M27 44h10v6H27Z" fill={Y} {...s} /><path d="M29 50h6v10h-6Z" fill={R} {...s} />
  </>,
  usta: <>
    <path d="M32 8c9 0 21 12 21 27S43 57 32 57 11 50 11 35 23 8 32 8Z" fill={Y} {...s} />
    <ellipse cx="32" cy="39" rx="12.500" ry="11.500" fill={W} {...s} />
    <path d="M32 13c3 3 5 6 5 10H27c0-4 2-7 5-10Z" fill={R} {...s} />
    <circle cx="19" cy="31" r="2.200" fill={T} {...s} strokeWidth="1.600" /><circle cx="45" cy="31" r="2.200" fill={T} {...s} strokeWidth="1.600" />
  </>,
  kum: <>
    <path d="M16 9h32M16 55h32" fill="none" {...s} strokeWidth="4.600" />
    <path d="M19 11h26c0 11-6 14-10 21 4 7 10 10 10 21H19c0-11 6-14 10-21-4-7-10-10-10-21Z" fill={W} {...s} />
    <path d="M23 19h18c-2 5-6 8-9 13-3-5-7-8-9-13Z" fill={Y} /><path d="M22 52c1-6 6-8 10-10 4 2 9 4 10 10Z" fill={Y} />
    <path d="M32 32v10" stroke={Y} strokeWidth="2.200" />
    <circle cx="12" cy="32" r="3" fill={T} {...s} strokeWidth="1.600" /><circle cx="52" cy="32" r="3" fill={T} {...s} strokeWidth="1.600" />
  </>,
  bereket: <>
    <path d="M32 60V22" fill="none" {...s} strokeWidth="3" />
    {[0, 1, 2].map((i) => <g key={i}>
      <path d={`M32 ${47 - i * 10}c-3-8-9-10-14-9 0 7 6 12 14 13Z`} fill={i === 1 ? R : Y} {...s} />
      <path d={`M32 ${47 - i * 10}c3-8 9-10 14-9 0 7-6 12-14 13Z`} fill={i === 1 ? R : Y} {...s} />
    </g>)}
    <path d="M32 24c-5-6-5-12 0-19 5 7 5 13 0 19Z" fill={Y} {...s} />
    <path d="M32 59c-7 0-12-3-14-8 7-1 12 2 14 8ZM32 59c7 0 12-3 14-8-7-1-12 2-14 8Z" fill={T} {...s} />
  </>,
}

export default function Charm({ id, size = 64 }) {
  return <svg className="charm" width={`${size / 16}rem`} height={`${size / 16}rem`} viewBox="0 0 64 64" aria-hidden="true">{ART[id]}</svg>
}

// Lale: Dalgalar modunda bir can
export function Tulip({ on = true, size = 30 }) {
  return (
    <svg className={`tulip ${on ? 'on' : 'off'}`} width={`${size / 16}rem`} height={`${size / 12.8}rem`} viewBox="0 0 32 40" aria-hidden="true">
      <path d="M16 38V22" stroke={on ? '#3f8f6a' : 'currentColor'} strokeWidth="2.600" strokeLinecap="round" fill="none" />
      <path className="leaf" d="M16 36c-6-1-10-5-11-12 6 1 10 5 11 12ZM16 36c6-1 10-5 11-12-6 1-10 5-11 12Z" fill={on ? '#3f8f6a' : 'none'} stroke={on ? 'none' : 'currentColor'} strokeWidth="1.600" />
      <path className="cup" d="M16 24c-6 0-9.500-3.500-9.500-9C6.500 9 8.500 5 9 2c2.500 1.500 4 3.500 4.500 6C14 5.500 15 3.500 16 1.500c1 2 2 4 2.500 6.500C19 5.500 20.500 3.500 23 2c.5 3 2.500 7 2.500 13 0 5.500-3.500 9-9.500 9Z" fill={on ? '#e2452f' : 'none'} stroke={on ? '#fff3e6' : 'currentColor'} strokeWidth="1.600" strokeLinejoin="round" />
      {on && <path d="M16 23c-3-3-3.500-9 0-15 3.500 6 3 12 0 15Z" fill="#a82a1f" />}
    </svg>
  )
}
