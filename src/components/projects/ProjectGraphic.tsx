import type { ProjectGraphicName } from "@/types/project";
const paw = <><ellipse cx="150" cy="122" rx="28" ry="22" /><ellipse cx="117" cy="87" rx="10" ry="15" transform="rotate(-20 117 87)" /><ellipse cx="139" cy="72" rx="10" ry="15" /><ellipse cx="163" cy="73" rx="10" ry="15" /><ellipse cx="185" cy="88" rx="10" ry="15" transform="rotate(20 185 88)" /></>;
const scenes: Record<ProjectGraphicName, React.ReactNode> = {
  "pet-commerce": <><path d="M76 69h22l18 87h104l19-69H103m19 84a7 7 0 1 0 0 14 7 7 0 0 0 0-14m88 0a7 7 0 1 0 0 14 7 7 0 0 0 0-14" /><g transform="translate(50 15) scale(.65)">{paw}</g><path d="M57 123h22m-11-11v22" /></>,
  "animal-health": <><path d="M210 130c25-20 47-39 35-58-10-15-26-13-35 1-9-14-25-16-35-1-12 19 10 38 35 58Z" /><g transform="translate(-15 10) scale(.9)">{paw}</g><path d="M65 174h55l10-16 12 27 14-21 10 10h65" /></>,
  events: <><rect x="73" y="45" width="155" height="133" rx="10" /><path d="m73 67 77 55 78-55m-128 90 27-27m76 27-27-27" /><circle cx="222" cy="172" r="24" /><path d="m210 172 8 8 16-19" /></>,
  network: <><rect x="120" y="30" width="60" height="42" rx="5" /><path d="M150 72v40H65v28m85-28h85v28m-85-28v28" /><rect x="40" y="140" width="50" height="40" rx="4" /><rect x="125" y="140" width="50" height="40" rx="4" /><rect x="210" y="140" width="50" height="40" rx="4" /></>,
  data: <><ellipse cx="65" cy="65" rx="30" ry="12" /><path d="M35 65v75c0 16 60 16 60 0V65m-60 38c0 16 60 16 60 0m17 8h70m-12-12 12 12-12 12" /><rect x="195" y="48" width="70" height="125" rx="5" /><path d="M208 150V120h10v30m10 0V90h10v60m10 0V70h8v80" /></>,
  "shared-list": <><path d="M117 47h92v136h-92Zm15 29 5 5 10-13m12 7h32m-59 28 5 5 10-13m12 7h32m-59 28 5 5 10-13m12 7h32" /><circle cx="69" cy="87" r="15" /><path d="M43 132c0-33 52-33 52 0m0-20h22m92-20h25m-8-8 8 8-8 8" /></>,
  education: <><path d="m52 82 98-43 98 43-98 43Zm35 16v44c36 25 90 25 126 0V98m35-16v70m-6-1h12M94 183h113" /><path d="M109 159v24m44-21v21m35-24v24" /></>,
  invoices: <><path d="M99 34h104v159l-13-7-13 7-13-7-13 7-13-7-13 7-13-7-13 7ZM116 61h64m-64 23h39m-39 28h64m-64 23h64m-64 23h27" /><circle cx="216" cy="142" r="31" /><path d="M220 124h-11a9 9 0 0 0 0 18h9a9 9 0 0 1 0 18h-12m8-40v44" /></>,
  music: <><path d="M157 50v103m0-89 67-19v91m-67-66 67-19" /><ellipse cx="139" cy="157" rx="18" ry="13" transform="rotate(-20 139 157)" /><ellipse cx="206" cy="140" rx="18" ry="13" transform="rotate(-20 206 140)" /><path d="M63 87h45m-45 18h30M52 158h30m8 0h12m-35 24h115" /></>,
  gym: <><path d="M75 108h150M63 85h17v47H63Zm17-17h20v81H80Zm120 0h20v81h-20Zm20 17h17v47h-17ZM121 177h58m-29-29v29" /><circle cx="150" cy="52" r="12" /><path d="M125 78c0-15 50-15 50 0" /></>,
  rental: <><path d="m67 122 16-50h120l30 50v42H67Zm0 0h166M87 72l-8 50m112-50 20 50M86 144h18m91 0h18M81 164v16h25v-16m87 0v16h25v-16" /><path d="M123 48h54m-12-12 12 12-12 12" /></>,
  comparison: <><path d="M150 43v135m-55 0h110M76 74h148m-148 0-26 60h52Zm148 0-26 60h52Z" /><path d="M50 134c10 22 42 22 52 0m96 0c10 22 42 22 52 0" /><circle cx="150" cy="74" r="8" /><path d="M78 48h23m100 128h24" /></>,
  corporate: <><path d="m150 35 90 52v99H60V87ZM60 87h180M93 109v53m38-53v53m38-53v53m38-53v53M46 186h208" /><path d="m124 70 26-16 26 16-26 15Z" /><path d="M46 123H27m246 0h-19" /></>,
  grooming: <><g transform="translate(5 2) scale(.85)">{paw}</g><circle cx="201" cy="159" r="12" /><circle cx="227" cy="159" r="12" /><path d="m207 149 21-51m-7 51-21-51M67 153l5-12 5 12 12 5-12 5-5 12-5-12-12-5Z" /></>,
  payroll: <><circle cx="95" cy="68" r="18" /><path d="M62 121c0-42 66-42 66 0" /><path d="M149 51h81v122h-81Zm16 27h48m-48 20h30m-30 21h48m-48 20h48" /><path d="M62 152h48m-48 18h63" /><circle cx="220" cy="170" r="22" /><path d="m210 170 7 7 14-16" /></>,
  library: <><path d="M52 182h196M64 58h30v124H64Zm37-14h35v138h-35Zm43 27h28v111h-28Zm32-21 29-8 35 132-29 8Z" /><path d="M72 78h14m-14 83h14m23-95h19m-19 94h19m23-67h14m-14 66h14m24-90 15-4m10 94 15-4" /></>,
  tasks: <><rect x="106" y="31" width="90" height="162" rx="13" /><path d="M135 44h32m-25 134h18m-38-98 7 7 13-17m12 9h27m-59 35 7 7 13-17m12 9h27m-59 35 7 7 13-17m12 9h27" /><path d="M66 79h22m-11-11v22m142 54h18" /></>,
  transport: <><path d="M74 116h152v49H74Zm10 0 20-39h98l15 39m-66-39v39M91 139h17m84 0h17M86 165v15h23v-15m78 0v15h23v-15M128 66h46V52h-46Z" /><path d="M50 83V54h29m143 132h27v-30" /></>,
  interactive: <><path d="M58 48h40v19H58Zm48 0h40v19h-40Zm48 0h40v19h-40Zm48 0h40v19h-40ZM82 75h40v19H82Zm48 0h40v19h-40Zm48 0h40v19h-40Z" /><circle cx="182" cy="130" r="7" /><path d="m176 137-35 38m16-56 10 6M109 180h67v10h-67" /></>,
  "cloud-lab": <><path d="M98 112a27 27 0 0 1-5-53 48 48 0 0 1 90-14 34 34 0 0 1 30 67ZM150 112v28H75v28m75-28h75v28m-75-28v28" /><path d="M54 169h43v23H54Zm75 0h43v23h-43Zm75 0h43v23h-43Z" /><path d="m132 81 12 12 25-29" /></>,
  "containers-lab": <><path d="m60 99 45-25 45 25v51l-45 25-45-25Zm0 0 45 25 45-25m-45 25v51m45-76 45-25 45 25v51l-45 25-45-25Zm0 0 45 25 45-25m-45 25v51M104 75V47l46-26 45 26v28m-91-28 46 26 45-26m-45 26v25" /></>,
  "api-lab": <><path d="M52 74h53v73H52Zm143 0h53v73h-53ZM105 110h90m-13-13 13 13-13 13M68 94l-9 16 9 16m20-32 9 16-9 16m124-32-9 16 9 16m19-32 9 16-9 16M105 58h90m-13-13 13 13-13 13M195 169h-90m13-13-13 13 13 13" /></>,
};
export function ProjectGraphic({ name }: { name: ProjectGraphicName }) {
  return <svg viewBox="0 0 300 220" width="300" height="220" fill="none" aria-hidden="true" focusable="false"><g opacity=".2" stroke="currentColor"><circle cx="150" cy="110" r="94" /><path d="M28 199h244" /></g><g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{scenes[name]}</g></svg>;
}
