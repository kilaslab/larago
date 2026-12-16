// Dashed chart grid. Ported from Loopo by Ingot UI (MIT), https://github.com/jubayer910/Loopo

export default function GridLines({
    width,
    height,
    rows,
    left = 0,
}: {
    width: number;
    height: number;
    rows: number;
    left?: number;
}) {
    const lines = Array.from({ length: rows + 1 }, (_, i) => ({ y: (height / rows) * i, base: i === rows }));

    return (
        <g>
            {lines.map((line) => (
                <line
                    key={line.y}
                    x1={left}
                    x2={width}
                    y1={line.y}
                    y2={line.y}
                    style={{ stroke: line.base ? 'var(--fu-grid-base)' : 'var(--fu-grid)' }}
                    strokeDasharray={line.base ? undefined : '3 3'}
                />
            ))}
        </g>
    );
}
