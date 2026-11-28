import { ServiceIcon } from "@/components/ServiceIcon";
import type { ServiceIcon as IconName } from "@/types/service";

const nodes: { x: number; y: number; label: string; icon: IconName }[] = [
  { x: 90, y: 135, label: "Software", icon: "code" },
  { x: 365, y: 95, label: "Cloud", icon: "cloud" },
  { x: 425, y: 310, label: "Inteligencia artificial", icon: "automation" },
  { x: 240, y: 435, label: "Automatización", icon: "flow" },
  { x: 65, y: 335, label: "Seguridad", icon: "shield" },
];

export function HeroGraphic() {
  return (
    <div className="connected-graphic" aria-hidden="true">
      <svg className="architecture-svg" viewBox="0 0 520 520" fill="none" focusable="false">
        <defs>
          <radialGradient id="architecture-glow"><stop stopColor="#2779e8" stopOpacity=".22" /><stop offset="1" stopColor="#2779e8" stopOpacity="0" /></radialGradient>
          <linearGradient id="architecture-plane" x1="130" y1="180" x2="390" y2="390" gradientUnits="userSpaceOnUse"><stop stopColor="#214d80" /><stop offset="1" stopColor="#101e34" /></linearGradient>
          <linearGradient id="architecture-edge" x1="110" y1="140" x2="390" y2="390" gradientUnits="userSpaceOnUse"><stop stopColor="#9dd5ff" /><stop offset="1" stopColor="#326bb4" /></linearGradient>
        </defs>
        <circle cx="260" cy="265" r="250" fill="url(#architecture-glow)" />
        <ellipse cx="260" cy="280" rx="215" ry="150" stroke="#254367" strokeDasharray="3 10" transform="rotate(-28 260 280)" />
        <g stroke="#437eb7" strokeWidth="1.5">
          <path d="M90 135 180 135 260 240M365 95 365 175 280 240M425 310 365 310 290 280M240 435 240 350 260 290M65 335 140 335 225 280" />
        </g>
        <path d="m130 305 130-75 130 75-130 75Z" fill="#0d1d32" stroke="#34567c" />
        <path d="m130 282 130-75 130 75-130 75Z" fill="#152d4b" stroke="#4779ac" />
        <path d="m130 250 130-75 130 75-130 75Z" fill="url(#architecture-plane)" stroke="url(#architecture-edge)" strokeWidth="1.5" />
        <path d="m130 250 130 75 130-75M260 325v32" stroke="#79bbfc" strokeOpacity=".55" />
        <path d="m219 250 41-24 41 24-41 24Z" fill="#3382d3" fillOpacity=".2" stroke="#a6dcff" />
        <path d="M260 205v-16m0 122v-16m-83-45h17m132 0h17" stroke="#95d0ff" strokeWidth="2" />
        <circle cx="260" cy="250" r="5" fill="#bcE5ff" />
        {nodes.map(node => <circle key={node.label} cx={node.x} cy={node.y} r="5" fill="#83c7ff" stroke="#123252" strokeWidth="5" />)}
      </svg>
      {nodes.map(node => (
        <div key={node.label} className="architecture-node" style={{ left: `${node.x / 5.2}%`, top: `${node.y / 5.2}%` }}>
          <span className="architecture-node-icon"><ServiceIcon name={node.icon} /></span>
          <span>{node.label}</span>
        </div>
      ))}
      <p className="architecture-caption">Tecnología conectada con tu negocio</p>
    </div>
  );
}
