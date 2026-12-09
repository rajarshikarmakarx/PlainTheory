import {
  Binary,
  BookOpen,
  BrainCircuit,
  Cpu,
  Database,
  Layers,
  Network,
  Terminal,
} from "lucide-react";

const ICON_MAP = {
  cpu: Cpu,
  brain: BrainCircuit,
  layers: Layers,
  binary: Binary,
  network: Network,
  database: Database,
  terminal: Terminal,
  book: BookOpen,
} as const;

export function TrackIcon({
  name,
  className = "size-4",
}: {
  name?: string;
  className?: string;
}) {
  const key = (name || "book").toLowerCase() as keyof typeof ICON_MAP;
  const Icon = ICON_MAP[key] ?? BookOpen;
  return <Icon className={className} aria-hidden />;
}
