// Local zero is the tip on the 293-unit selection arc, including at mobile scale.
export function NatalIndex(){
  return <g transform="translate(0 -293)" stroke="none">
    <g className="natal-index" fill="#952911">
      <g className="index-fine" stroke="#81552c" strokeWidth=".75" fill="#f9ebd3">
        <path d="M-44 -24A320 320 0 0 1 -14 -26.7M14 -26.7A320 320 0 0 1 44 -24" fill="none"/>
        <circle cx="-45.5" cy="-23.8" r="1.6"/>
        <circle cx="45.5" cy="-23.8" r="1.6"/>
        <path d="M-6 -33L6 -21M6 -33L-6 -21"/>
      </g>
      <path className="index-star" fillRule="evenodd" d="
        M0 -41Q1 -28 12 -27Q2 -26 0 0Q-2 -26 -12 -27Q-1 -28 0 -41Z
        M0 -30.5L2.1 -27L0 -23.5L-2.1 -27Z"/>
    </g>
  </g>;
}
