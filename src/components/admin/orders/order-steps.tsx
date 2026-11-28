import { AlertIcon, CheckIcon } from "@/components/icons";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { orderFlow, orderProgress, STATUS_LABELS, type Fulfilment, type OrderStatus } from "@/lib/order-status";
import { cn } from "@/lib/utils";

/** Where the order is in its flow: done steps ticked, the current one in brand yellow. */
export function OrderSteps({ status, fulfilment }: { status: OrderStatus; fulfilment: Fulfilment }) {
  if (status === "CANCELLED") {
    return (
      <Alert variant="destructive">
        <AlertIcon />
        <AlertTitle>Commande annulée</AlertTitle>
        <AlertDescription>Elle ne sera pas préparée. Plus aucune action n&apos;est possible.</AlertDescription>
      </Alert>
    );
  }
  const steps = orderFlow(fulfilment);
  const { current } = orderProgress(status, fulfilment);
  const finished = status === "COMPLETED";
  return (
    <ol aria-label="Avancement de la commande" className="grid rounded-2xl bg-card p-4 shadow-sm ring-1 ring-border sm:px-6" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
      {steps.map((step, i) => {
        const done = i < current || finished;
        const now = i === current && !finished;
        return (
          <li key={step} aria-current={now ? "step" : undefined} className="relative flex flex-col items-center gap-2 text-center">
            {i > 0 && (
              <span aria-hidden className={cn("absolute right-1/2 top-3.5 h-0.5 w-full", i <= current || finished ? "bg-foreground" : "bg-border")} />
            )}
            <span
              className={cn(
                "relative z-10 grid size-7 place-items-center rounded-full text-xs font-bold",
                done && "bg-foreground text-background",
                now && "bg-brand text-ink ring-4 ring-brand/30",
                !done && !now && "bg-muted text-muted-foreground",
              )}
            >
              {done ? <CheckIcon className="size-4" /> : i + 1}
            </span>
            <span className={cn("text-xs font-semibold leading-tight", !done && !now && "text-muted-foreground")}>{STATUS_LABELS[step]}</span>
          </li>
        );
      })}
    </ol>
  );
}
