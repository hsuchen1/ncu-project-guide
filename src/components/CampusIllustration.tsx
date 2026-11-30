export default function CampusIllustration() {
  return (
    <div className="campus-art" aria-hidden="true">
      <i className="crosshair campus-cross" />
      <svg className="campus-drawing" viewBox="0 0 483 525" xmlns="http://www.w3.org/2000/svg">
        <image href={`${import.meta.env.BASE_URL}assets/ncu-gate.png`} width="483" height="525" />
        {/* Outlined traditional Kai lettering stays identical across browsers and devices. */}
        <rect x="119" y="267" width="250" height="34" fill="var(--paper)" />
        <path d="M150 267v34m31-34v34m31-34v34m31-34v34m31-34v34m31-34v34m31-34v34m31-34v34M119 279h250" stroke="#687077" strokeWidth=".6" opacity=".17" />
        <image href={`${import.meta.env.BASE_URL}assets/ncu-inscription.svg`} x="133" y="270" width="222" height="30" />
      </svg>
    </div>
  );
}
