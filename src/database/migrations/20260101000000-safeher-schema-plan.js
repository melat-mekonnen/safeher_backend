// Migration execution is intentionally not generated or run in the foundation phase.
// Build an ordered migration from the approved DBML before enabling database writes.

export async function up() {
  throw new Error('No executable schema migration has been generated');
}

export async function down() {
  throw new Error('No schema migration has been applied');
}
