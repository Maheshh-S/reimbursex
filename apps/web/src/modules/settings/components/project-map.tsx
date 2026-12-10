import { useTranslations } from "next-intl";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { SettingsTitle } from "./settings-typography";

function ProjectMap({ content }: { content: string }) {
	const t = useTranslations("modules.settings.nav");

	return (
		<main className="py-16" data-slot="project-map">
			<article className="container max-w-4xl">
				<header className="mb-8">
					<SettingsTitle>{t("items.projectMap.label")}</SettingsTitle>
					<p className="mt-1 text-base-500 text-sm">
						{t("items.projectMap.description")}
					</p>
				</header>
				<div className="text-base-700 text-sm leading-6">
					<ReactMarkdown
						components={{
							h1: ({ ...props }) => (
								<h2
									{...props}
									className="mt-8 font-semibold text-base-800 text-xl first:mt-0"
								/>
							),
							h2: ({ ...props }) => (
								<h3
									{...props}
									className="mt-7 font-semibold text-base-800 text-lg first:mt-0"
								/>
							),
							h3: ({ ...props }) => (
								<h4
									{...props}
									className="mt-6 font-medium text-base text-base-800 first:mt-0"
								/>
							),
							p: ({ ...props }) => <p {...props} className="mt-4 first:mt-0" />,
							ul: ({ ...props }) => (
								<ul {...props} className="mt-3 ml-6 list-disc space-y-2 first:mt-0" />
							),
							ol: ({ ...props }) => (
								<ol
									{...props}
									className="mt-3 ml-6 list-decimal space-y-2 first:mt-0"
								/>
							),
							li: ({ ...props }) => <li {...props} className="pl-1" />,
							strong: ({ ...props }) => (
								<strong {...props} className="font-semibold text-base-800" />
							),
							a: ({ ...props }) => (
								<a
									{...props}
									className="font-medium text-accent-700 underline underline-offset-4"
								/>
							),
							blockquote: ({ ...props }) => (
								<blockquote
									{...props}
									className="mt-4 border-base-300 border-l-2 pl-4 text-base-600"
								/>
							),
							pre: ({ ...props }) => (
								<pre
									{...props}
									className="mt-4 overflow-x-auto rounded-md bg-base-100 p-4 text-xs leading-5"
								/>
							),
							code: ({ ...props }) => (
								<code
									{...props}
									className="rounded bg-base-100 px-1 py-0.5 font-mono text-xs"
								/>
							),
							table: ({ ...props }) => (
								<div className="mt-4 overflow-x-auto">
									<table
										{...props}
										className="w-full border-collapse text-left text-sm"
									/>
								</div>
							),
							th: ({ ...props }) => (
								<th
									{...props}
									className="border-base-300 border-b px-3 py-2 font-semibold"
								/>
							),
							td: ({ ...props }) => (
								<td
									{...props}
									className="border-base-200 border-b px-3 py-2 align-top"
								/>
							),
						}}
						remarkPlugins={[remarkGfm]}
					>
						{content}
					</ReactMarkdown>
				</div>
			</article>
		</main>
	);
}

export { ProjectMap };
