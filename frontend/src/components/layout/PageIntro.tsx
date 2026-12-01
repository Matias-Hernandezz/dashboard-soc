export function PageIntro({ title, description }: { title: string; description?: string }) {
  return (
    <header className="space-y-1.5">
      <h2 className="text-[1.625rem] font-semibold leading-tight tracking-tight text-foreground">{title}</h2>
      {description ? (
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">{description}</p>
      ) : null}
    </header>
  );
}
