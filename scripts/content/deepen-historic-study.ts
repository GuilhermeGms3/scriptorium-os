import { DatabaseSync } from "node:sqlite";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { HISTORIC_ACERVO_READINGS } from "../../src/lib/content/study-lessons/historic-acervo-readings";
import { importThematicReadings } from "../../src/lib/application/thematic-reading-service";
import { ContextualReadingService } from "../../src/lib/application/contextual-reading-service";
import type { WorkspaceDatabase, WorkspaceRow } from "../../src/lib/workspace-runtime/protocol";
import { WorkspaceLock } from "../../src/lib/workspace-runtime/workspace-lock.server";
import { WORKSPACE_SCHEMA_VERSION } from "../database/workspace-migrate";
import { historicStudyPackages } from "./historic-study-packages";

const [workspace, destination, mode, ...flags] = process.argv.slice(2);
if (!workspace || !destination || !mode || !["--dry-run", "--publish", "--verify"].includes(mode))
  throw Error(
    "Uso: deepen-historic-study <workspace> <staging> --dry-run|--publish|--verify [--runtime-stopped --without-full-backup]",
  );
const publishing = mode === "--publish";
if (
  publishing &&
  (!flags.includes("--runtime-stopped") || !flags.includes("--without-full-backup"))
)
  throw Error(
    "Publicação exige runtime parado e escolha explícita --without-full-backup. A transação usa rollback; não cria snapshot completo.",
  );
const path = resolve(workspace);
if (!existsSync(path)) throw Error("Workspace ausente; nenhum banco criado.");
const lock = publishing ? WorkspaceLock.acquire(dirname(path)) : undefined;
const db = new DatabaseSync(path, { readOnly: !publishing });
let active = false;
try {
  db.exec("PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;");
  if (
    Number(db.prepare("SELECT max(version) n FROM workspace_migrations").get()?.["n"]) !==
    WORKSPACE_SCHEMA_VERSION
  )
    throw Error("Esquema divergente; esta operação não aplica migrations.");
  const packages = historicStudyPackages(HISTORIC_ACERVO_READINGS, (checksum, page) => {
    const document = db.prepare("SELECT id FROM private_documents WHERE checksum=?").get(checksum);
    if (!document) throw Error("Edição exata não instalada.");
    const row = db
      .prepare("SELECT text FROM private_document_pages WHERE document_id=? AND page_index=?")
      .get(document["id"]!, page - 1);
    if (typeof row?.["text"] !== "string") throw Error("Página sem texto.");
    return row["text"];
  });
  const output = resolve(destination);
  mkdirSync(output, { recursive: true });
  writeFileSync(join(output, "packages.json"), JSON.stringify(packages, null, 2), { mode: 0o600 });
  const adapter: WorkspaceDatabase = {
    persistence: "installation",
    async query(sql, bind = []) {
      lock?.assertOwned();
      return db.prepare(sql).all(...bind) as WorkspaceRow[];
    },
    async execute() {
      throw Error("Operação avulsa recusada.");
    },
    async transaction(statements) {
      if (mode === "--verify" && statements.length)
        throw Error("Lote não incorporado; escrita recusada.");
      if (!publishing) return;
      lock!.assertOwned();
      for (const statement of statements) db.prepare(statement.sql).run(...(statement.bind ?? []));
    },
    async reset() {
      throw Error("Este comando não apaga acervos.");
    },
  };
  if (publishing) {
    db.exec("BEGIN IMMEDIATE");
    active = true;
  }
  let thematicImported = 0,
    thematicReused = 0;
  for (const batch of packages.thematic) {
    const result = await importThematicReadings(JSON.stringify(batch), adapter);
    thematicImported += result.imported;
    thematicReused += result.reused;
  }
  const contextual = await ContextualReadingService.importJson(
    JSON.stringify(packages.contextual),
    adapter,
  );
  if (publishing) {
    lock!.assertOwned();
    if (db.prepare("PRAGMA foreign_key_check").all().length)
      throw Error("Violação de integridade; publicação revertida.");
    db.exec("COMMIT");
    active = false;
  }
  const report = {
    mode,
    readings: HISTORIC_ACERVO_READINGS.length,
    thematicImported,
    thematicReused,
    contextual,
    fullBackupCreated: false,
  };
  writeFileSync(join(output, `receipt-${mode.slice(2)}.json`), JSON.stringify(report, null, 2), {
    mode: 0o600,
  });
  console.log(JSON.stringify(report, null, 2));
} finally {
  if (active) db.exec("ROLLBACK");
  db.close();
  lock?.release();
}
