import { rpShort } from '../lib/format'

const parts = [
  { key: 'family', label: 'Keluarga' },
  { key: 'self', label: 'Diri sendiri' },
  { key: 'future', label: 'Masa depan' },
] as const
export type Amounts = Record<(typeof parts)[number]['key'], number>
const seeds = [[22, 24], [36, 12], [50, 22], [62, 10], [76, 24], [44, 38], [30, 40], [68, 38]]

/** Tebal tiap isian mengikuti porsinya. `target` dalam persen. */
export function Sandwich({ amounts, target, small }: { amounts: Amounts; target?: Amounts; small?: boolean }) {
  const total = amounts.family + amounts.self + amounts.future
  return (
    <div className={`sandwich ${small ? 'small' : ''}`}>
      <div className="bun-top" aria-hidden>{seeds.map(([x, y]) => <i key={x} style={{ left: `${x}%`, top: y }} />)}</div>
      {parts.map(({ key, label }) => {
        const share = total ? amounts[key] / total : 0
        return (
          <div key={key} className={`layer ${key}`} style={{ height: `calc((50px + ${share * 130}px) * var(--k, 1))` }}>
            <span className="font-bold">
              {label}
              {target && <span className="block text-[13px] font-medium">Target {target[key]}%</span>}
            </span>
            <span className="text-right">
              <span className="block text-xl leading-tight font-bold">{Math.round(share * 100)}%</span>
              {target && <span className="text-[13px] font-medium">{rpShort(amounts[key])}</span>}
            </span>
          </div>
        )
      })}
      <div className="bun-bottom" aria-hidden />
    </div>
  )
}
