// Shared SVG defs for Loopo charts. Ported from Loopo by Ingot UI (MIT), https://github.com/jubayer910/Loopo
import { Fragment } from 'react';

import { mix, type ChartIds } from './chart-kit';

export default function ChartDefs({ ids, colors }: { ids: ChartIds; colors: Record<string, string> }) {
    const entries = Object.entries(colors);

    return (
        <defs>
            {entries.map(([key, color]) => (
                <Fragment key={key}>
                    <linearGradient id={ids.grad(key)} x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0" style={{ stopColor: mix(color, 0.13) }} />
                        <stop offset="1" style={{ stopColor: color }} />
                    </linearGradient>
                    <linearGradient id={ids.area(key)} x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0" style={{ stopColor: color }} stopOpacity="0.16" />
                        <stop offset="1" style={{ stopColor: color }} stopOpacity="0" />
                    </linearGradient>
                </Fragment>
            ))}
            <pattern id={ids.hatch} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="1.3" height="5" style={{ fill: 'var(--fu-mix, #fff)' }} opacity="0.6" />
            </pattern>
            <filter id={ids.shadow} x="-20%" y="-20%" width="140%" height="160%">
                <feDropShadow dx="0" dy="1" stdDeviation="0.7" floodColor="#0d0d12" floodOpacity="0.09" />
            </filter>
        </defs>
    );
}
