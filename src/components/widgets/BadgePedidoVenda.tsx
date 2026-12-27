export function BadgePedidoVenda({ numero }: { numero: string }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700">
      Pedido de venda:
      <strong className="min-w-0 break-all font-mono font-extrabold text-slate-950">
        {numero}
      </strong>
    </span>
  );
}
