import {
  PRIVATE_STUDY_READINGS,
  SUMMA_READING_NOTICE,
  type PrivateStudyReading,
} from "../content/private-study-readings";
import { PrivateDocumentRepository } from "../repositories/private-document-repository";
import { sha256Hex } from "../workspace-runtime/secure-context";
import type { TopicReading } from "./study-topic-service";
import { getWorkspaceDatabase } from "../workspace-runtime/workspace-database";

interface Dependencies {
  document: (checksum: string) => Promise<{
    id: string;
    title: string;
    checksum: string;
    language?: string | undefined;
  } | null>;
  page: (id: string, index: number) => Promise<{ text: string } | null>;
  unit?: (
    id: string,
    page: number,
    start: number,
    end: number,
    textChecksum: string,
  ) => Promise<string | undefined>;
}

/** A locator becomes available only when its exact edition AND extracted page match.
 * No book scan, no invented excerpts, no promotion to a verified doctrinal claim.
 */
export async function loadCuratedTopicReadings(
  topicId: string,
  dependencies: Dependencies = {
    document: (checksum) => PrivateDocumentRepository.findByChecksum(checksum),
    page: (id, index) => PrivateDocumentRepository.getPage(id, index),
    unit: async (id, page, start, end, textChecksum) => {
      const db = await getWorkspaceDatabase();
      const rows = await db.query(
        `SELECT u.id FROM semantic_units u JOIN semantic_unit_spans s ON s.unit_id=u.id WHERE u.document_id=? AND u.method='documentary-thematic:v1' AND u.text_checksum=? AND s.page_index=? AND s.start_offset=? AND s.end_offset=? AND NOT EXISTS(SELECT 1 FROM semantic_unit_spans other WHERE other.unit_id=u.id AND other.ordinal<>s.ordinal) LIMIT 1`,
        [id, textChecksum, page - 1, start, end],
      );
      return rows[0] ? String(rows[0]["id"]) : undefined;
    },
  },
  catalog: readonly PrivateStudyReading[] = PRIVATE_STUDY_READINGS,
): Promise<{ items: TopicReading[]; warnings: string[] }> {
  const selected = catalog.filter((reading) => reading.topics.includes(topicId));
  const checksums = [...new Set(selected.map((reading) => reading.checksum))];
  const documents = new Map(
    await Promise.all(
      checksums.map(async (checksum) => [checksum, await dependencies.document(checksum)] as const),
    ),
  );
  const warnings = new Set<string>();
  const items: TopicReading[] = [];
  for (const reading of selected) {
    const document = documents.get(reading.checksum);
    if (!document || document.checksum !== reading.checksum) continue;
    const page = await dependencies.page(document.id, reading.page - 1);
    if (
      !page ||
      (await sha256Hex(new TextEncoder().encode(page.text))) !== reading.pageTextChecksum
    ) {
      warnings.add(
        "Uma leitura selecionada mudou de extração ou está sem página; o vínculo não foi disponibilizado. Confira a edição na Biblioteca.",
      );
      continue;
    }
    const selection = reading.selection;
    if (
      selection &&
      (!Number.isSafeInteger(selection.start) ||
        !Number.isSafeInteger(selection.end) ||
        selection.start < 0 ||
        selection.end <= selection.start ||
        selection.end > page.text.length)
    ) {
      warnings.add("Um intervalo de leitura está inválido; o vínculo não foi disponibilizado.");
      continue;
    }
    const quote = selection ? page.text.slice(selection.start, selection.end) : "";
    const unitId = selection
      ? await dependencies.unit?.(
          document.id,
          reading.page,
          selection.start,
          selection.end,
          await sha256Hex(quote),
        )
      : undefined;
    items.push({
      id: `selected:${reading.id}`,
      title: document.title,
      locator: `${reading.locator} · p. física ${reading.page}`,
      excerpt: quote,
      origin: "private-curated",
      ...(document.language ? { language: document.language } : {}),
      guidance: `${reading.purpose} ${reading.notice ?? (selection ? "Trecho literal selecionado na edição instalada. Curadoria contextual assistida; consulte a seção completa antes de concluir." : reading.id.startsWith("summa-") ? SUMMA_READING_NOTICE : "Leitura de partida na edição privada identificada. A página pode começar ou terminar no meio da seção; consulte as páginas vizinhas na Biblioteca. A posição do autor não representa uma interpretação universal do sistema.")}`,
      source: {
        kind: "private-document",
        documentId: document.id,
        page: reading.page,
        title: document.title,
        ...(unitId ? { unitId } : {}),
        ...(selection
          ? {
              selection: {
                start: unitId ? 0 : selection.start,
                end: unitId ? quote.length : selection.end,
                quote,
              },
            }
          : {}),
      },
    });
  }
  return { items, warnings: [...warnings] };
}
