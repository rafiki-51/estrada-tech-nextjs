import type { ServicePageContent } from "@/types/service-page";
import styles from "./services.module.css";

export function ServiceHeroGraphic({ name }: { name: ServicePageContent["hero"]["graphic"] }) {
  if (name === "consulting") {
    return (
      <svg className={styles.graphic} viewBox="0 0 420 340" fill="none" aria-hidden="true" focusable="false">
        <g fill="#101d31" stroke="#689acb" strokeWidth="1.5"><rect x="40" y="60" width="78" height="62" rx="9" /><rect x="40" y="140" width="78" height="62" rx="9" /><rect x="40" y="220" width="78" height="62" rx="9" /></g>
        <g stroke="#8abef0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M56 80h45m-45 15h32m-32 65h45m-45 15h32m-32 65h45m-45 15h32M118 91h25v160h-25m25-80h27m-8-8 8 8-8 8" /></g>
        <circle cx="218" cy="171" r="48" fill="#142d49" stroke="#8abef0" strokeWidth="1.5" />
        <path d="m238 151-10 30-30 10 10-30Z" stroke="#a5d9ff" strokeWidth="2" strokeLinejoin="round" />
        <path d="M266 171h32m-8-8 8 8-8 8" stroke="#8abef0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="298" y="112" width="85" height="118" rx="9" fill="#101d31" stroke="#689acb" strokeWidth="1.5" />
        <g stroke="#8abef0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M314 133h53m-53 18h39m-39 18h45m-39 23 10 10 20-23" /></g>
      </svg>
    );
  }
  if (name === "transformation") {
    return (
      <svg className={styles.graphic} viewBox="0 0 420 340" fill="none" aria-hidden="true" focusable="false">
        <g stroke="#689acb" strokeWidth="1.5"><path d="M108 100h62m80 0h62M108 250h62m80 0h62M210 135v70" /></g>
        <g fill="#101d31" stroke="#689acb" strokeWidth="1.5"><rect x="40" y="65" width="68" height="70" rx="9" /><rect x="312" y="65" width="68" height="70" rx="9" /><rect x="40" y="215" width="68" height="70" rx="9" /><rect x="312" y="215" width="68" height="70" rx="9" /></g>
        <rect x="170" y="65" width="80" height="70" rx="12" fill="#142d49" stroke="#8abef0" strokeWidth="1.5" />
        <circle cx="210" cy="88" r="10" stroke="#a5d9ff" strokeWidth="2" /><path d="M190 119c0-27 40-27 40 0" stroke="#a5d9ff" strokeWidth="2" />
        <rect x="170" y="215" width="80" height="70" rx="12" fill="#142d49" stroke="#8abef0" strokeWidth="1.5" />
        <g stroke="#8abef0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M57 86h34m-34 14h28m-28 14h21M326 116V83h38m-29 24v-9m10 9V88m10 19v-14" />
          <path d="M54 234h40v29H54Zm0 0 20 16 20-16M330 234h32v31h-32Zm0 9h32m-22-9v31m11-31v31" />
          <path d="M183 237h16v16h-16Zm38 12h16v16h-16Zm-22-4h12v12h10" />
          <path d="m205 165 10 10-10 10" />
        </g>
        <g fill="#93cfff"><circle cx="139" cy="100" r="4" /><circle cx="281" cy="100" r="4" /><circle cx="139" cy="250" r="4" /><circle cx="281" cy="250" r="4" /></g>
      </svg>
    );
  }
  if (name === "security") {
    return (
      <svg className={styles.graphic} viewBox="0 0 420 340" fill="none" aria-hidden="true" focusable="false">
        <g stroke="#689acb" strokeWidth="1.5"><path d="M112 100h40m116 0h40M112 250h40m116 0h40" /></g>
        <path d="m210 72 58 25v75c0 51-58 84-58 84s-58-33-58-84V97Z" fill="#142d49" stroke="#8abef0" strokeWidth="2" />
        <path d="m185 158 18 18 34-40" stroke="#a5d9ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <g fill="#101d31" stroke="#689acb" strokeWidth="1.5"><rect x="42" y="65" width="70" height="70" rx="10" /><rect x="308" y="65" width="70" height="70" rx="10" /><rect x="42" y="215" width="70" height="70" rx="10" /><rect x="308" y="215" width="70" height="70" rx="10" /></g>
        <g stroke="#8abef0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="77" cy="88" r="9" /><path d="M59 116c0-24 36-24 36 0" />
          <path d="M326 115a12 12 0 0 1-2-24 20 20 0 0 1 37-5 15 15 0 0 1 4 29Z" />
          <circle cx="68" cy="243" r="9" /><path d="m75 250 18 18m-6-6 5-5m-11-1 5-5" />
          <path d="M326 229h32v32h-32Zm7 8h18m-18 7h14" /><circle cx="342" cy="259" r="7" /><path d="m337 266-2 10 7-4 7 4-2-10" />
        </g>
        <g fill="#93cfff"><circle cx="132" cy="100" r="4" /><circle cx="288" cy="100" r="4" /><circle cx="132" cy="250" r="4" /><circle cx="288" cy="250" r="4" /></g>
      </svg>
    );
  }
  if (name === "ai") {
    return (
      <svg className={styles.graphic} viewBox="0 0 420 340" fill="none" aria-hidden="true" focusable="false">
        <g stroke="#689acb" strokeWidth="1.5"><path d="M110 115h50m100 0h50M110 245h50m100 0h50M210 160v40" /></g>
        <rect x="160" y="65" width="100" height="100" rx="20" fill="#142d49" stroke="#8abef0" strokeWidth="1.5" />
        <g stroke="#a5d9ff" strokeWidth="2" strokeLinecap="round"><path d="m185 115 25-24 25 24-25 24Zm0 0h50m-25-24v48M177 49v16m22-16v16m22-16v16m22-16v16" /></g>
        <rect x="45" y="80" width="65" height="70" rx="8" fill="#101d31" stroke="#689acb" /><path d="M60 99h35m-35 15h28m-28 15h20" stroke="#8abef0" strokeWidth="2" strokeLinecap="round" />
        <g fill="#101d31" stroke="#689acb" strokeWidth="1.5"><rect x="310" y="80" width="65" height="70" rx="8" /><rect x="45" y="210" width="65" height="70" rx="8" /><rect x="310" y="210" width="65" height="70" rx="8" /></g>
        <path d="m325 115 12 12 22-25M60 230h35m-35 15h28m-28 15h35M327 230h31v30h-31Zm0 0 15 12 16-12" stroke="#8abef0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="m160 225 50-25 50 25v40l-50 25-50-25Z" fill="#142d49" stroke="#8abef0" strokeWidth="1.5" />
        <path d="m190 245 14 14 27-30" stroke="#a5d9ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <g fill="#93cfff"><circle cx="135" cy="115" r="4" /><circle cx="285" cy="115" r="4" /><circle cx="135" cy="245" r="4" /><circle cx="285" cy="245" r="4" /></g>
      </svg>
    );
  }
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