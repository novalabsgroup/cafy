import { cn } from "@/components/ui/cn";

export function SectionHeading({
  id,
  title,
  subtitle,
  className,
  align = "start",
}: {
  id?: string;
  title: string;
  subtitle?: string | null;
  className?: string;
  align?: "start" | "center";
}) {
  return (
    <div className={cn("reveal max-w-2xl", align === "center" && "mx-auto text-center", className)}>
      <h2 id={id} className="font-display text-3xl leading-tight text-ink sm:text-4xl">{title}</h2>
      {subtitle ? <p className="mt-3 text-lg leading-relaxed text-ink-2">{subtitle}</p> : null}
    </div>
  );
}
