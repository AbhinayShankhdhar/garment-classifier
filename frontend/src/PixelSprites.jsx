// Little floating pixel creatures in the background (our own designs)
const SHAPES = {
  blob: [
    "..XXXXX..",
    ".XXXXXXX.",
    "XX.XXX.XX",
    "XXXXXXXXX",
    "XXXXXXXXX",
    "X.X.X.X.X",
  ],
  bug: [
    "X.......X",
    ".X.....X.",
    ".XXXXXXX.",
    "XX.XXX.XX",
    "XXXXXXXXX",
    ".X.X.X.X.",
  ],
  squid: [
    "...XXX...",
    ".XXXXXXX.",
    "XXXXXXXXX",
    "XX.XXX.XX",
    "..XX.XX..",
    ".X.....X.",
  ],
};

function Sprite({ shape, color, size }) {
  const rows = SHAPES[shape];
  return (
    <svg width={size} height={(size * rows.length) / rows[0].length} viewBox={`0 0 ${rows[0].length} ${rows.length}`} shapeRendering="crispEdges">
      {rows.flatMap((row, y) =>
        [...row].map((c, x) => (c === "X" ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={color} /> : null))
      )}
    </svg>
  );
}

// position (%), shape, color, size (px), animation delay (s)
const SPRITES = [
  [3, 8, "squid", "#f28b82", 28, 0],
  [10, 46, "bug", "#5ee08a", 30, 1.2],
  [5, 78, "blob", "#7aa7ff", 22, 2.1],
  [93, 12, "squid", "#ff8fb1", 30, 0.6],
  [88, 40, "blob", "#5fd3e8", 34, 1.8],
  [95, 70, "bug", "#f5c84c", 28, 0.3],
  [55, 4, "bug", "#a78bfa", 26, 2.5],
  [48, 90, "squid", "#c4e86b", 26, 1.4],
  [70, 82, "blob", "#e879f9", 24, 0.9],
];

const BITS = [
  [14, 30, "♪", "#9db7ff"], [4, 60, "★", "#9db7ff"], [80, 22, "♥", "#b9c8ff"],
  [62, 60, "★", "#c3d0ff"], [30, 92, "♪", "#b9c8ff"],
];

export default function PixelSprites() {
  return (
    <div className="sprites" aria-hidden="true">
      {SPRITES.map(([left, top, shape, color, size, delay], i) => (
        <div key={i} className="sprite" style={{ left: `${left}%`, top: `${top}%`, animationDelay: `${delay}s` }}>
          <Sprite shape={shape} color={color} size={size} />
        </div>
      ))}
      {BITS.map(([left, top, ch, color], i) => (
        <span key={`b${i}`} className="bit" style={{ left: `${left}%`, top: `${top}%`, color, animationDelay: `${i * 0.7}s` }}>
          {ch}
        </span>
      ))}
    </div>
  );
}
