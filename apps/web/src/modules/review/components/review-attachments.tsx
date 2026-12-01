"use client";

import {
	Badge,
	Button,
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	Skeleton,
} from "@reimbursex/ui";
import { DownloadIcon, EyeIcon, FileIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type React from "react";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import {
	Box,
	BoxItem,
	BoxItemContent,
	BoxItemDescription,
	BoxItemIcon,
	BoxItemTitle,
} from "@/components/box";
import { cn, formatBytes } from "@/lib/utils";
import type { ReviewAttachment, ReviewLoadState } from "./review-types";

function ReviewAttachments({
	attachments,
	className,
	errorMessage,
	loading,
	...props
}: React.ComponentProps<"section"> & {
	attachments?: ReviewAttachment[];
} & ReviewLoadState) {
	const t = useTranslations("modules.review.attachments");

	if (loading) {
		return (
			<section className={cn("space-y-4", className)} {...props}>
				<AttachmentsHeader attachments={[]} loading />
				<Skeleton className="min-h-32 w-full" />
			</section>
		);
	}

	if (errorMessage || !attachments) {
		return (
			<section className={cn("space-y-4", className)} {...props}>
				<AttachmentsHeader attachments={[]} />
				<div className="flex min-h-24 flex-col items-center justify-center gap-1 rounded-md border border-dashed px-6 py-10">
					<p className="text-center font-medium text-destructive text-sm">
						{t("loadErrorTitle")}
					</p>
					<p className="text-center text-xs">{errorMessage ?? t("unknownError")}</p>
				</div>
			</section>
		);
	}

	if (attachments.length === 0) {
		return (
			<section className={cn("space-y-4", className)} {...props}>
				<AttachmentsHeader attachments={attachments} />
				<div className="flex min-h-24 flex-col items-center justify-center gap-1 rounded-md border border-dashed px-6 py-10">
					<p className="text-center font-medium text-sm">{t("emptyTitle")}</p>
					<p className="text-center text-muted-foreground text-xs">
						{t("emptyDescription")}
					</p>
				</div>
			</section>
		);
	}

	return (
		<section className={cn("space-y-4", className)} {...props}>
			<AttachmentsHeader attachments={attachments} />
			<Box>
				{attachments.map((attachment) => (
					<AttachmentItem attachment={attachment} key={attachment.id} />
				))}
			</Box>
		</section>
	);
}

function AttachmentsHeader({
	className,
	attachments,
	loading,
	...props
}: React.ComponentProps<"div"> & {
	attachments: ReviewAttachment[];
	loading?: boolean;
}) {
	const t = useTranslations("modules.review.attachments");

	return (
		<div
			className={cn("flex items-center justify-start gap-2", className)}
			data-slot="attachments-header"
			{...props}
		>
			<p className="font-semibold text-zinc-800">{t("title")}</p>
			{loading ? (
				<Skeleton className="h-5 w-7 rounded-full" />
			) : (
				<Badge variant={"secondary"}>{attachments.length}</Badge>
			)}
			<AttachmentsDownloadAll
				attachments={attachments}
				className={"ml-auto translate-x-2.5"}
				disabled={loading}
			/>
		</div>
	);
}

function AttachmentsDownloadAll({
	className,
	attachments,
	disabled,
	onClick,
	...props
}: React.ComponentProps<typeof Button> & {
	attachments: ReviewAttachment[];
}) {
	const t = useTranslations("modules.review.attachments");

	const triggerDownload = useCallback((url: string, filename: string) => {
		const link = document.createElement("a");
		link.href = url;
		link.download = filename;
		link.rel = "noopener";
		document.body.appendChild(link);
		link.click();
		document.body.removeChild(link);
	}, []);

	const handleDownloadAll: NonNullable<
		React.ComponentProps<typeof Button>["onClick"]
	> = (event) => {
		onClick?.(event);

		if (
			event.defaultPrevented ||
			event.baseUIHandlerPrevented ||
			attachments.length === 0
		) {
			return;
		}

		for (const attachment of attachments) {
			triggerDownload(
				`/api/attachments/${attachment.id}?download=1`,
				attachment.originalName,
			);
		}

		toast.success(t("downloadAllSuccess"));
	};

	return (
		<Button
			className={cn("text-blue-500 hover:text-blue-500", className)}
			data-slot="attachments-download-all"
			disabled={disabled || attachments.length === 0}
			onClick={handleDownloadAll}
			variant={"ghost"}
			{...props}
		>
			{t("downloadAllAction")}
			<DownloadIcon />
		</Button>
	);
}

function AttachmentItem({ attachment }: { attachment: ReviewAttachment }) {
	const t = useTranslations("modules.review.attachments");
	const [previewOpen, setPreviewOpen] = useState(false);

	const dotIndex = attachment.originalName.lastIndexOf(".");
	const fileExtension =
		dotIndex !== -1
			? attachment.originalName.slice(dotIndex + 1).toUpperCase()
			: "—";
	const isImage = ["JPG", "JPEG", "PNG", "GIF", "WEBP"].includes(fileExtension);

	function handleDownload(e: React.MouseEvent) {
		e.stopPropagation();
		const link = document.createElement("a");
		link.href = `/api/attachments/${attachment.id}?download=1`;
		link.download = attachment.originalName;
		document.body.appendChild(link);
		link.click();
		document.body.removeChild(link);
		toast.success(t("downloadSuccess"));
	}

	return (
		<>
			<BoxItem
				key={attachment.id}
				onClick={() => isImage && setPreviewOpen(true)}
				variant="clickable"
			>
				<BoxItemIcon>
					<FileIcon />
				</BoxItemIcon>
				<BoxItemContent>
					<BoxItemTitle className="truncate">{attachment.originalName}</BoxItemTitle>
					<div className="flex items-center justify-start gap-1.5">
						<BoxItemDescription>
							{formatBytes(Number(attachment.size))}
						</BoxItemDescription>
						<BoxItemDescription className="text-zinc-600">•</BoxItemDescription>
						<BoxItemDescription>{fileExtension}</BoxItemDescription>
					</div>
				</BoxItemContent>
				<div className="ml-auto flex items-center justify-center gap-1">
					{isImage && (
						<Button
							className="cursor-pointer text-muted-foreground hover:text-foreground"
							onClick={(e) => {
								e.stopPropagation();
								setPreviewOpen(true);
							}}
							size="sm"
							variant="ghost"
						>
							Preview
							<EyeIcon />
						</Button>
					)}
					<Button
						className={"cursor-pointer text-blue-500 hover:text-blue-500"}
						onClick={handleDownload}
						size={"sm"}
						variant={"ghost"}
					>
						{t("downloadAction")}
						<DownloadIcon />
					</Button>
				</div>
			</BoxItem>
			{isImage && (
				<Dialog onOpenChange={setPreviewOpen} open={previewOpen}>
					<DialogContent className="max-w-2xl">
						<DialogHeader>
							<DialogTitle className="truncate pr-6">
								{attachment.originalName}
							</DialogTitle>
						</DialogHeader>
						<div className="flex max-h-[75vh] items-center justify-center overflow-auto rounded-lg border bg-muted/30 p-2">
							{/* eslint-disable-next-line @next/next/no-img-element */}
							<img
								alt={attachment.originalName}
								className="max-h-[70vh] w-auto rounded object-contain"
								src={`/api/attachments/${attachment.id}`}
							/>
						</div>
					</DialogContent>
				</Dialog>
			)}
		</>
	);
}

export { ReviewAttachments };
