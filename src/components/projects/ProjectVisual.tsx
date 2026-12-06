import Image from "next/image";
import type { ProjectVisual as Visual } from "@/types/project";
import { ProjectGraphic } from "./ProjectGraphic";
import styles from "./projects.module.css";
export function ProjectVisual({ visual, priority = false }: { visual: Visual; priority?: boolean }) {
  return <figure className={styles.visual}>
    {visual.kind === "illustration" ? <><div className={`${styles.art} ${styles[visual.tone]}`}><ProjectGraphic name={visual.graphic} /></div><figcaption>Representación conceptual</figcaption></> : <><div className={styles.image}><Image src={visual.src} alt={visual.alt} width={visual.width} height={visual.height} priority={priority} sizes="(max-width: 600px) 100vw, (max-width: 1000px) 50vw, 33vw" /></div>{visual.caption && <figcaption>{visual.caption}</figcaption>}</>}
  </figure>;
}
