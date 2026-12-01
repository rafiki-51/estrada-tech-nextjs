import type { ServicePageContent } from "@/types/service-page";
import styles from "./services.module.css";

export function ServiceHeroGraphic({ name }: { name: ServicePageContent["hero"]["graphic"] }) {
  if (name === "software") {
    return (
<svg className={styles.graphic} viewBox="0 0 420 340" fill="none" aria-hidden="true" focusable="false">
            <defs><linearGradient id="software-surface" x1="50" y1="50" x2="370" y2="300" gradientUnits="userSpaceOnUse"><stop stopColor="#1d416b" /><stop offset="1" stopColor="#101d31" /></linearGradient></defs>
            <path d="M85 95H40v170h80m195-170h65v170h-80" stroke="#5288bd" strokeWidth="2" />
            <rect x="70" y="45" width="280" height="195" rx="14" fill="url(#software-surface)" stroke="#689acb" />
            <path d="M70 82h280" stroke="#689acb" /><circle cx="89" cy="64" r="3" fill="#93cfff" /><circle cx="101" cy="64" r="3" fill="#93cfff" />
            <rect x="93" y="104" width="60" height="112" rx="6" fill="#0d1a2c" stroke="#355e8a" />
            <path d="M104 123h37m-37 16h27m-27 16h32m-32 16h22" stroke="#78a8d5" strokeWidth="3" strokeLinecap="round" />
            <path d="m211 119-21 19 21 19m45-38 21 19-21 19m-17-44-11 51" stroke="#a5d9ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="175" y="182" width="150" height="34" rx="6" fill="#2269b5" fillOpacity=".35" stroke="#568ac3" />
            <rect x="125" y="255" width="170" height="58" rx="12" fill="#142d49" stroke="#6aa6df" />
            <path d="M210 240v15m-59 29h32m54 0h32" stroke="#7fbfff" strokeWidth="2" />
            <path d="m200 284 10-10 10 10-10 10Z" fill="#8ecbff" />
            <circle cx="40" cy="170" r="6" fill="#93cfff" /><circle cx="380" cy="170" r="6" fill="#93cfff" />
          </svg>
    );
  }
  return (
    <svg className={styles.graphic} viewBox="0 0 420 340" fill="none" aria-hidden="true" focusable="false">
      <path d="M210 166v33M95 231v-32h230v32m-115-32v32" stroke="#6aa6df" strokeWidth="2" />
      <path d="M132 166a37 37 0 0 1-7-73 65 65 0 0 1 122-24 47 47 0 0 1 40 97Z" fill="#142d49" stroke="#8abef0" strokeWidth="2" />
      <path d="m178 117 20 19 35-38" stroke="#a5d9ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <g fill="#101d31" stroke="#689acb" strokeWidth="1.5">
        <rect x="48" y="231" width="94" height="64" rx="9" /><rect x="163" y="231" width="94" height="64" rx="9" /><rect x="278" y="231" width="94" height="64" rx="9" />
      </g>
      <g stroke="#8abef0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M66 252h57m-57 20h57m-48-20h1m-1 20h1" />
        <path d="m194 250-12 13 12 13m32-26 12 13-12 13m-12-31-8 36" />
        <path d="M299 251c0-9 52-9 52 0s-52 9-52 0Zm0 0v24c0 9 52 9 52 0v-24m-52 12c0 9 52 9 52 0" />
      </g>
      <g fill="#93cfff"><circle cx="95" cy="199" r="4" /><circle cx="210" cy="199" r="4" /><circle cx="325" cy="199" r="4" /></g>
    </svg>
  );
}