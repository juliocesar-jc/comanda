export function StoreSkeleton() {
  return (
    <div className="min-h-dvh" role="status" aria-label="Carregando a loja">
      <div className="h-[34svh] max-h-[500px] min-h-56 animate-pulse bg-wash lg:h-[52svh]" />
      <div className="mx-auto max-w-[1280px] space-y-4 px-4 pt-6 lg:px-16">
        <div className="h-14 w-3/4 animate-pulse rounded-control bg-wash" />
        <div className="h-6 w-1/2 animate-pulse rounded-control bg-wash" />
      </div>
    </div>
  );
}

export function FormSkeleton() {
  return (
    <div role="status" aria-label="Carregando" className="mx-auto max-w-[1080px] space-y-4 px-4 py-8">
      <div className="h-10 w-2/3 animate-pulse rounded-control bg-wash" />
      <div className="h-40 animate-pulse rounded-card bg-wash" />
      <div className="h-56 animate-pulse rounded-card bg-wash" />
    </div>
  );
}
