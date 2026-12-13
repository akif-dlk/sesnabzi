import { ClipboardList } from 'lucide-react'
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { SURVEY_OPTIONS, SURVEY_QUESTIONS } from '../../data/content'
import { COLORS, axisProps, tooltipProps } from '../charts/chartTheme'
import { Badge, Card, CardTitle } from '../ui/ui'

/** Anket sonucunu grup bazında ve madde madde gösterir. */
export default function SurveyResult({ survey }) {
  const groups = {}
  for (const q of SURVEY_QUESTIONS) {
    const g = (groups[q.group] ??= { group: q.group, got: 0, max: 0 })
    g.got += (survey.answers[q.id] ?? 0) * q.weight
    g.max += 2 * q.weight
  }
  const data = Object.values(groups).map((g) => ({ group: g.group, skor: Math.round((g.got / g.max) * 100) }))
  const positives = SURVEY_QUESTIONS.filter((q) => (survey.answers[q.id] ?? 0) > 0)

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <Card className="lg:col-span-2">
        <CardTitle icon={ClipboardList} sub="Her grupta işaretlenen belirtilerin ağırlıklı oranı">
          Belirti grupları
        </CardTitle>
        <div className="h-56">
          <ResponsiveContainer>
            <BarChart data={data} layout="vertical" margin={{ left: 10, right: 16 }}>
              <XAxis type="number" domain={[0, 100]} {...axisProps} unit="%" />
              <YAxis type="category" dataKey="group" {...axisProps} width={90} />
              <Tooltip {...tooltipProps} formatter={(v) => [`%${v}`, 'Skor']} />
              <Bar dataKey="skor" radius={[0, 8, 8, 0]} animationDuration={1000}>
                {data.map((d) => (
                  <Cell key={d.group} fill={d.skor >= 60 ? COLORS.parkinson : d.skor >= 35 ? COLORS.amber : COLORS.healthy} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <Card className="lg:col-span-3">
        <CardTitle sub={`${positives.length} / ${SURVEY_QUESTIONS.length} maddede belirti bildirdiniz`}>Bildirdiğiniz belirtiler</CardTitle>
        {positives.length ? (
          <ul className="space-y-2.5">
            {positives.map((q) => {
              const a = survey.answers[q.id]
              return (
                <li key={q.id} className="flex items-start justify-between gap-3 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/50">
                  <span className="text-slate-700 dark:text-slate-300">{q.text}</span>
                  <Badge color={a === 2 ? 'rose' : 'amber'} className="shrink-0">
                    {SURVEY_OPTIONS[a].label}
                  </Badge>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="text-sm text-slate-500">Hiçbir maddede belirti bildirmediniz.</p>
        )}
      </Card>
      <details className="rounded-2xl border border-slate-200 bg-white/60 p-4 text-sm lg:col-span-5 dark:border-slate-800 dark:bg-slate-900/40">
        <summary className="cursor-pointer font-semibold text-slate-800 dark:text-slate-200">Soruların kaynağı ve ağırlıkları</summary>
        <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          Maddeler aşağıdaki klinik ölçütlerden seçildi. Ağırlıklar bu projenin tasarım kararıdır: bir veri setinde eğitilmemiş ve doğrulanmamıştır.
          Anket skoru bir tanı ölçeği değildir.
        </p>
        <table className="mt-3 w-full text-left text-xs">
          <thead>
            <tr className="text-slate-500">
              <th className="py-1 pr-3 font-semibold">Madde</th>
              <th className="py-1 pr-3 font-semibold">Ağırlık</th>
              <th className="py-1 font-semibold">Kaynak</th>
            </tr>
          </thead>
          <tbody>
            {SURVEY_QUESTIONS.map((q) => (
              <tr key={q.id} className="border-t border-slate-200/70 align-top dark:border-slate-800">
                <td className="py-1.5 pr-3 font-medium text-slate-700 dark:text-slate-300">{q.source.split(': ')[0]}</td>
                <td className="py-1.5 pr-3 tabular-nums">{q.weight}</td>
                <td className="py-1.5 text-slate-600 dark:text-slate-400">{q.source.split(': ').slice(1).join(': ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  )
}
