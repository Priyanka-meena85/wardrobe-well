import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="container-page py-12" role="status" aria-label="Loading">
      <Skeleton className="h-10 w-1/3" />
      <Skeleton className="mt-6 h-64 w-full" />
    </div>
  );
}
