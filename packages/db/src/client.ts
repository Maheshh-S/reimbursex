import type { PrismaClient } from "./generated/prisma/client";

const g = globalThis as unknown as {
	__reimbursex_db: PrismaClient | undefined;
};

export function createDbClient(create: () => PrismaClient): PrismaClient {
	if (!g.__reimbursex_db) {
		g.__reimbursex_db = create();
	}
	return g.__reimbursex_db;
}
