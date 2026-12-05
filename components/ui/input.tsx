import * as React from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      className={cn("h-9 w-full rounded-md border bg-background px-3 py-1 text-sm focus-visible:outline-2 focus-visible:outline-ring file:mr-3 file:border-0 file:bg-transparent file:font-medium", className)}
      {...props}
    />
  );
}
