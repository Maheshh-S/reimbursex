import { Skeleton } from "@reimbursex/ui";

export default function AppLoading() {
	return (
		<div
			aria-busy="true"
			aria-label="Loading workspace"
			className="fade-in container max-w-7xl animate-in space-y-6 py-8 duration-150"
			role="status"
		>
			<div className="flex items-center justify-between gap-4">
				<div className="space-y-2">
					<Skeleton className="h-7 w-52 rounded-md" />
					<Skeleton className="h-4 w-80 rounded-md" />
				</div>
				<div className="flex items-center gap-2">
					<Skeleton className="h-9 w-28 rounded-md" />
					<Skeleton className="h-9 w-36 rounded-md" />
				</div>
			</div>
			<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
				<Skeleton className="h-28 rounded-xl" />
				<Skeleton className="h-28 rounded-xl" />
				<Skeleton className="h-28 rounded-xl" />
				<Skeleton className="h-28 rounded-xl" />
			</div>
			<div className="rounded-xl border bg-card p-4">
				<div className="mb-4 flex items-center justify-between">
					<Skeleton className="h-5 w-40" />
					<Skeleton className="h-8 w-56" />
				</div>
				<div className="space-y-3">
					<Skeleton className="h-11 w-full rounded-lg" />
					<Skeleton className="h-11 w-full rounded-lg" />
					<Skeleton className="h-11 w-full rounded-lg" />
					<Skeleton className="h-11 w-full rounded-lg" />
					<Skeleton className="h-11 w-full rounded-lg" />
				</div>
			</div>
		</div>
	);
}
