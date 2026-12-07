export function RouteArt({ compact = false }: { compact?: boolean }) {
  return (
    <svg
      className={compact ? "route-art compact" : "route-art"}
      viewBox="0 0 640 720"
      preserveAspectRatio={compact ? "xMidYMid slice" : "xMidYMid meet"}
      role="img"
      aria-label="Original illustration of Persian architecture, desert hills and branching travel routes"
    >
      <defs>
        <pattern id="grain" width="7" height="7" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="3" r=".6" fill="#24483e" opacity=".1" />
        </pattern>
      </defs>
      <rect width="640" height="720" fill="#e5ce91" />
      <circle cx="471" cy="146" r="64" fill="#f5f1e8" />
      <path d="M0 370Q130 240 290 357T640 330V720H0" fill="#b7bb9c" />
      <path d="M0 500Q180 326 371 460T640 436V720H0" fill="#9ba58a" />
      <path d="M0 602Q210 467 377 585T640 520V720H0" fill="#6b846d" />
      <g fill="#f5e6bf" stroke="#24483e" strokeWidth="2">
        <path d="M182 440V268H364V440Z" />
        <path d="M198 268Q273 135 348 268Z" fill="#24483e" />
        <path d="M235 440V338Q273 276 311 338V440Z" fill="#d5b875" />
        <path d="M252 440V350Q273 317 294 350V440" fill="#24483e" />
        <path d="M154 440V212H170V440M376 440V212H392V440" />
        <path
          d="M149 212L162 180L175 212ZM371 212L384 180L397 212Z"
          fill="#24483e"
        />
        <path d="M111 440H431V465H111Z" />
      </g>
      <path
        d="M468 720C460 626 210 594 254 512S480 479 441 404S506 318 540 320"
        fill="none"
        stroke="#f5f1e8"
        strokeWidth="4"
        strokeDasharray="8 9"
      />
      <path
        d="M254 512C210 470 107 540 60 495"
        fill="none"
        stroke="#f5f1e8"
        strokeWidth="3"
        strokeDasharray="8 9"
      />
      <g fill="#24483e" stroke="#f5f1e8" strokeWidth="3">
        <circle cx="254" cy="512" r="8" />
        <circle cx="441" cy="404" r="8" />
        <circle cx="540" cy="320" r="8" />
      </g>
      <rect width="640" height="720" fill="url(#grain)" />
      <text
        x="38"
        y="658"
        fill="#f5f1e8"
        fontFamily="Georgia,serif"
        fontSize="25"
      >
        Leave room for a different route.
      </text>
      <text
        x="38"
        y="686"
        fill="#f5f1e8"
        fontFamily="sans-serif"
        fontSize="12"
        letterSpacing="3"
      >
        A JOURNEY, STILL YOURS.
      </text>
    </svg>
  );
}
