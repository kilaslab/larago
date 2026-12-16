/*
 * Cohort retention grid in the Loopo style (accent tints, hairline cells).
 * Styled after the Loopo analytics template by Ingot UI (MIT), https://github.com/jubayer910/Loopo
 */
import { soft, type Cohort } from './chart-kit';

type Props = { cohorts: Cohort[]; periods: string[]; color?: string };

export default function CohortHeatmap({ cohorts, periods, color = 'var(--fu-accent)' }: Props) {
    // 100% retention = full accent, 0% = almost white.
    const cell = (v: number) => soft(color, 0.92 - (v / 100) * 0.82);

    return (
        <div className="w-full overflow-x-auto">
            <table className="w-full border-separate border-spacing-1 text-[12px]">
                <thead>
                    <tr className="text-fu-faint">
                        <th className="px-1 text-left font-medium">Cohort</th>
                        <th className="px-1 text-right font-medium">Users</th>
                        {periods.map((period) => (
                            <th key={period} className="px-1 text-center font-medium">
                                {period}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {cohorts.map((cohort) => (
                        <tr key={cohort.label}>
                            <td className="px-1 whitespace-nowrap text-fu-body">{cohort.label}</td>
                            <td className="px-1 text-right text-fu-muted tabular-nums">
                                {cohort.size.toLocaleString()}
                            </td>
                            {periods.map((period, i) => {
                                const v = cohort.values[i];

                                return (
                                    <td key={period} className="h-8 min-w-11 rounded-fu-xs text-center tabular-nums">
                                        {v !== undefined ? (
                                            <span
                                                className={`flex h-8 items-center justify-center rounded-fu-xs ${
                                                    v >= 55 ? 'text-fu-accent-ink' : 'text-fu-body'
                                                }`}
                                                style={{ background: cell(v) }}
                                            >
                                                {v}%
                                            </span>
                                        ) : (
                                            <span className="flex h-8 items-center justify-center rounded-fu-xs bg-fu-sunken"></span>
                                        )}
                                    </td>
                                );
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
