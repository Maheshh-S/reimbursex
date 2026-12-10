import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { readFile } = vi.hoisted(() => ({ readFile: vi.fn() }));

vi.mock("node:fs/promises", () => ({ readFile }));

import ProjectMapPage from "./page";

describe("the local project map route", () => {
	beforeEach(() => {
		vi.stubEnv("NODE_ENV", "development");
		readFile.mockResolvedValue("# Decision map");
	});

	afterEach(() => {
		vi.unstubAllEnvs();
		vi.resetAllMocks();
	});

	it("returns 404 outside development without reading the local file", async () => {
		vi.stubEnv("NODE_ENV", "production");

		await expect(ProjectMapPage()).rejects.toThrow(
			"NEXT_HTTP_ERROR_FALLBACK;404",
		);
		expect(readFile).not.toHaveBeenCalled();
	});

	it("reads and renders the map during development", async () => {
		const page = await ProjectMapPage();

		expect(readFile).toHaveBeenCalledWith(
			expect.stringMatching(/\.rederive[\\/]map\.md$/),
			"utf-8",
		);
		expect(page).toMatchObject({ props: { content: "# Decision map" } });
	});
});
