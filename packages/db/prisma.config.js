// Plain JS config for Docker, where runtime environment is injected directly.
// Local database scripts explicitly select prisma.config.ts to load .env.
export default {
	schema: "prisma/schema",
	migrations: {
		path: "prisma/migrations",
	},
	datasource: {
		url: process.env.DIRECT_URL || process.env.DATABASE_URL,
	},
};
