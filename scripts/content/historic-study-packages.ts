import { createHash } from "node:crypto";
import type { HistoricAcervoReading } from "../../src/lib/content/study-lessons/historic-acervo-readings";
import { ThematicReadingPackageSchema } from "../../src/lib/domain/thematic-reading";
import { ContextualReadingPackageSchema } from "../../src/lib/domain/contextual-reading";

export function historicStudyPackages(
  readings: readonly HistoricAcervoReading[],
  pageText: (checksum: string, page: number) => string,
) {
  const thematic = [];
  const notes = [];
  const seen = new Set<string>();
  for (const reading of readings) {
    if (seen.has(reading.id)) throw Error("Leitura duplicada.");
    seen.add(reading.id);
    const text = pageText(reading.checksum, reading.page);
    const interval = reading.selection;
    if (
      createHash("sha256").update(text).digest("hex") !== reading.pageTextChecksum ||
      !interval ||
      !Number.isSafeInteger(interval.start) ||
      !Number.isSafeInteger(interval.end) ||
      interval.start < 0 ||
      interval.end <= interval.start ||
      interval.end > text.length
    )
      throw Error(`Edição, página ou intervalo divergente: ${reading.id}`);
    const quote = text.slice(interval.start, interval.end);
    thematic.push(
      ThematicReadingPackageSchema.parse({
        format: "scriptorium-thematic-readings-v1",
        sourceChecksum: reading.checksum,
        entries: [
          {
            domain: "soteriology",
            context: {
              topicIds: reading.topics,
              locator: reading.locator,
              sectionPath: [reading.author, reading.locator],
              role: reading.author === "Tomás de Aquino" ? "response" : "section",
              author: reading.author,
              tradition: reading.tradition,
              rationale: reading.purpose,
              limitations: [
                "Recorte selecionado, não reconstrução integral da obra. Curadoria assistida; não aprovação teológica humana.",
              ],
            },
            fragments: [
              {
                physicalPage: reading.page,
                pageTextChecksum: reading.pageTextChecksum,
                startOffset: interval.start,
                endOffset: interval.end,
                quote,
              },
            ],
          },
        ],
      }),
    );
    for (const target of reading.targets) {
      notes.push({
        sourceChecksum: reading.checksum,
        fragments: [{ physicalPage: reading.page, quote }],
        rawReference: target.label,
        passage: {
          bookId: target.bookId,
          chapter: target.chapter,
          verseStart: target.verseStart,
          verseEnd: target.verseEnd,
          versificationSchemeId: "scriptorium-bcv-1",
        },
        relationScope: target.verseStart === target.verseEnd ? "verse" : "range",
        relationType: target.role === "proof-text" ? "cites" : "discusses",
        referenceRole: target.role,
        domains: ["theology", "soteriology"],
        analysis: {
          title: reading.locator,
          summary: quote,
          mode: "source-excerpt",
          rationale: reading.purpose,
          contentType: "theological-interpretation",
          limitations: [
            "Uso teológico da passagem pelo autor; não equivale automaticamente a comentário exegético do versículo.",
            "Seleção contextual assistida, sem revisão teológica humana independente.",
            ...(reading.id === "historic-source-john-spirit"
              ? [
                  "A edição contém remissões deslocadas; vínculo delimitado pelo contexto de João 6:60–69.",
                ]
              : []),
          ],
          sourceContext: {
            kind:
              reading.author === "Igreja Católica"
                ? "catechism"
                : reading.author === "Agostinho de Hipona"
                  ? "patristic-exposition"
                  : "theological-treatise",
            locator: reading.locator,
            sectionPath: [reading.author, reading.locator],
            authorLabel: reading.author,
            traditionLabel: reading.tradition,
          },
        },
      });
    }
  }
  return {
    thematic,
    contextual: ContextualReadingPackageSchema.parse({
      format: "scriptorium-contextual-reading-v1",
      batchId: "historic-acervo-20261213-v1",
      analyst: "Scriptorium — curadoria contextual assistida",
      createdAt: "2026-12-13T22:30:00Z",
      coverage:
        "Recortes selecionados de Agostinho, Suma, Catecismo e Institutas. Ligações explícitas com alcance delimitado; não leitura integral das obras nem aprovação humana.",
      notes,
    }),
  };
}
