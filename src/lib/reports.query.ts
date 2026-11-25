import { queryOptions } from "@tanstack/react-query";

import { listPublicCases } from "@/lib/reports.functions";

export const publicCasesQueryOptions = queryOptions({
  queryKey: ["public-cases"],
  queryFn: () => listPublicCases(),
});