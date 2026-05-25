import type { ReactNode } from "react";
import { Card, CardHeader } from "./Card";

export function ChartCard({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <Card className="overflow-hidden">
      <CardHeader title={title} action={action} />
      <div className="h-80 px-3 pb-4 pt-5">{children}</div>
    </Card>
  );
}
