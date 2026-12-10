import { readFile } from "node:fs/promises";
import path from "node:path";
import { notFound } from "next/navigation";
import { ProjectMap } from "@/modules/settings/components/project-map";

export default async function ProjectMapPage() {
	if (process.env.NODE_ENV !== "development") {
		notFound();
	}

	const content = await readFile(
		path.resolve(process.cwd(), "..", "..", ".rederive", "map.md"),
		"utf-8",
	);

	return <ProjectMap content={content} />;
}
