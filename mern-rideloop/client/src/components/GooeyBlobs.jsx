// Gooey SVG blobs (D10): pastel blobs that drift and merge through an
// SVG goo filter, used as the living background of the hero collage.
export default function GooeyBlobs({ className = '' }) {
  return (
    <div className={`gooey ${className}`} aria-hidden="true">
      <svg className="gooey-svg" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice">
        <defs>
          <filter id="goo">
            <feGaussianBlur in="SourceGraphic" stdDeviation="14" result="blur" />
            <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 19 -9" result="goo" />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
        <g filter="url(#goo)">
          <circle className="blob b1" cx="180" cy="180" r="90" fill="#ffd6e8" />
          <circle className="blob b2" cx="420" cy="120" r="70" fill="#c9f2dd" />
          <circle className="blob b3" cx="620" cy="220" r="100" fill="#e3d9ff" />
          <circle className="blob b4" cx="300" cy="340" r="80" fill="#ffe9a8" />
          <circle className="blob b5" cx="560" cy="380" r="64" fill="#cdebff" />
        </g>
      </svg>
    </div>
  );
}
