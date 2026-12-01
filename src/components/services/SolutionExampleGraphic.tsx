import type { ExampleGraphicName } from "@/types/service-page";

const illustrations: Record<ExampleGraphicName, React.ReactNode> = {
  "cloud-transition": <><rect x="20" y="60" width="70" height="80" rx="7" /><path d="M30 85h50m-50 25h50m10-10h40m-8-8 8 8-8 8M161 128a20 20 0 0 1-5-39 35 35 0 0 1 65-12 26 26 0 0 1 17 51Z" /><path d="m177 106 10 10 22-25" /></>,
  "cloud-delivery": <><rect x="15" y="70" width="55" height="55" rx="7" /><rect x="108" y="70" width="55" height="55" rx="7" /><rect x="201" y="70" width="55" height="55" rx="7" /><path d="m35 87-10 10 10 10m15-20 10 10-10 10M70 97h38m-8-8 8 8-8 8m63-8h38m-8-8 8 8-8 8m-73-13 15-8 15 8v16l-15 8-15-8Zm0 0 15 8 15-8m-15 8v16m81-19 8 8 15-18" /></>,
  "cloud-continuity": <><rect x="20" y="65" width="70" height="65" rx="7" /><rect x="180" y="65" width="70" height="65" rx="7" /><path d="M35 85h40m-40 20h40m120-20h40m-40 20h40M90 82h90m-9-8 9 8-9 8m9 25H90m9-8-9 8 9 8" /><path d="m118 148 17-8 17 8v15c0 10-17 18-17 18s-17-8-17-18Zm8 12 6 6 12-14" /></>,
  workflow: <><rect x="22" y="45" width="75" height="100" rx="8" /><path d="M38 68h40m-40 18h31m-31 18h35m-35 18h23M97 95h45m-9-8 9 8-9 8" /><rect x="150" y="45" width="95" height="42" rx="8" /><rect x="150" y="105" width="95" height="42" rx="8" /><path d="m168 65 6 6 12-13m-18 66 6 6 12-13m13-53h25m-25 60h25" /></>,
  exchange: <><rect x="20" y="50" width="85" height="95" rx="8" /><rect x="165" y="50" width="85" height="95" rx="8" /><path d="M35 76h55m-55 18h37m-37 18h45m-45 18h30m108-55 30-15 30 15v35l-30 15-30-15Zm0 0 30 15 30-15m-30 15v35M113 82h43m-8-8 8 8-8 8m8 27h-43m8-8-8 8 8 8" /></>,
  "work-order": <><rect x="48" y="30" width="175" height="135" rx="8" /><path d="M48 60h175m-150 20h14v14H73Zm28 7h90M73 112h14v14H73Zm28 7h60m-88 28h55" /><circle cx="208" cy="146" r="27" fill="#132338" /><path d="m195 146 9 9 17-20" /></>,
};
export function SolutionExampleGraphic({ name }: { name: ExampleGraphicName }) {
  return <svg viewBox="0 0 270 190" width="270" height="190" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{illustrations[name]}</svg>;
}
