import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { historicStudyPackages } from "./historic-study-packages";
import {
  HISTORIC_ACERVO_READINGS,
  type HistoricAcervoReading,
} from "../../src/lib/content/study-lessons/historic-acervo-readings";
import { HISTORIC_CHRISTIANITY_CHAPTERS } from "../../src/lib/content/study-lessons/historic-christianity";
import { guideCourse } from "../../src/lib/content/study-courses/guide-course";
import { buildStudyEditorial } from "../mobile/study-editorial";

const text =
  "Synthetic theological argument cites Romans, but other mentions do not imply additional links.";
const fixture = (): HistoricAcervoReading => ({
  ...HISTORIC_ACERVO_READINGS[0]!,
  pageTextChecksum: createHash("sha256").update(text).digest("hex"),
  selection: { start: 0, end: text.length },
  targets: [
    {
      bookId: "romans",
      chapter: 6,
      verseStart: 23,
      verseEnd: 23,
      label: "Romanos 6:23",
      role: "proof-text",
    },
  ],
});
describe("selected historical sources", () => {
  it("builds exact evidence and explicit doctrinal citations without inferring other destinations", () => {
    const result = historicStudyPackages([fixture()], () => text);
    expect(result.thematic[0]?.entries[0]?.fragments[0]?.quote).toBe(text);
    expect(result.contextual.notes).toHaveLength(1);
    expect(result.contextual.notes[0]).toMatchObject({
      referenceRole: "proof-text",
      relationType: "cites",
      analysis: {
        mode: "source-excerpt",
        summary: text,
        contentType: "theological-interpretation",
        sourceContext: { kind: "theological-treatise", authorLabel: "Tomás de Aquino" },
      },
    });
    expect(result.contextual.notes[0]?.additionalPassages).toEqual([]);
  });
  it("rejects changed editions/extraction, invalid intervals and duplicate selections", () => {
    expect(() => historicStudyPackages([fixture()], () => "Changed page")).toThrow("divergente");
    expect(() =>
      historicStudyPackages(
        [{ ...fixture(), selection: { start: 0, end: text.length + 1 } }],
        () => text,
      ),
    ).toThrow("divergente");
    expect(() => historicStudyPackages([fixture(), fixture()], () => text)).toThrow("duplicada");
  });
  it("connects all chapters to available selected sources and preserves their reading identities", () => {
    const course = guideCourse("cristianismo-historico")!;
    for (const lesson of course.modules[0]!.lessons) {
      expect(lesson.acervoReadings?.topicId).toBe("study-guide:cristianismo-historico");
      expect(lesson.acervoReadings?.readingIds.length).toBeGreaterThan(0);
      expect(lesson.passages?.length).toBeGreaterThan(0);
    }
    expect(HISTORIC_ACERVO_READINGS).toHaveLength(28);
    expect(HISTORIC_ACERVO_READINGS.reduce((sum, r) => sum + r.targets.length, 0)).toBe(25);
    const readings = new Map(HISTORIC_ACERVO_READINGS.map((r) => [r.id, r]));
    const mobile = buildStudyEditorial();
    for (const chapter of HISTORIC_CHRISTIANITY_CHAPTERS) {
      expect(chapter.readingIds?.length, chapter.id).toBeGreaterThan(0);
      for (const id of chapter.readingIds ?? [])
        expect(readings.get(id)?.chapterIds).toContain(chapter.id);
      expect(chapter.paragraphs.length).toBeGreaterThanOrEqual(3);
      expect(chapter.comparisonParagraphs?.length).toBeGreaterThan(0);
      expect(mobile.chapters[chapter.id]?.paragraphs).toEqual([
        ...chapter.paragraphs,
        ...(chapter.comparisonParagraphs ?? []),
      ]);
      const projected = course.modules[0]!.lessons.find((lesson) => lesson.id === chapter.id)!;
      expect(projected.sections.find((section) => section.collapsible)?.paragraphs).toEqual(
        chapter.comparisonParagraphs,
      );
    }
    expect(new Set(HISTORIC_ACERVO_READINGS.map((r) => r.checksum)).size).toBe(7);
  });
});
