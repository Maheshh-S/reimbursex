import { Skeleton } from "@reimbursex/ui";

export default function AdminLoading() {
	return (
		<div className="container max-w-7xl space-y-6 py-8">
			<div className="flex items-center justify-between">
				<Skeleton className="h-7 w-56" />
				<Skeleton className="h-9 w-36" />
			</div>
			<Skeleton className="h-10 w-full rounded-md" />
			<Skeleton className="h-96 w-full rounded-lg" />
		</div>
	);
}
