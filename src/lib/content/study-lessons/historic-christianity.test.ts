import { describe, expect, it } from "vitest";
import { lessonForTopic, LESSON_REFERENCES } from "./catalog";
import { HISTORIC_CHRISTIANITY_CHAPTERS } from "./historic-christianity";
import { STUDY_SKILL_NODES } from "../study-skill-tree";
import { studyGuideById, guideIdForNode } from "../study-guides";
import { buildStudyEditorial } from "../../../../scripts/mobile/study-editorial";
import { BIBLIA_LIVRE_BOOKS } from "../../corpus-config/biblia-livre";

describe("Cristianismo histórico e discernimento", () => {
  const id = "cristianismo-historico";
  it("liga o novo ramo a aulas desenvolvidas e fontes existentes sem páginas fictícias", () => {
    const guide = studyGuideById(id)!;
    const node = STUDY_SKILL_NODES.find((item) => item.pathId === id)!;
    expect(guideIdForNode(node)).toBe(id);
    expect(
      guide.resources.some((item) => item.workId === "work:aquinas-summa-prima-secundae"),
    ).toBe(true);
    const lesson = lessonForTopic({ id: `study-guide:${id}`, title: guide.title })!;
    expect(lesson.chapters).toHaveLength(13);
    expect(lesson.chapters.map((item) => item.id)).toEqual(
      HISTORIC_CHRISTIANITY_CHAPTERS.map((item) => item.id),
    );
    const references = new Set(LESSON_REFERENCES.map((item) => item.id));
    const books = new Map<string, number>(
      Object.values(BIBLIA_LIVRE_BOOKS).map(([book, , , chapters]) => [book, chapters]),
    );
    for (const chapter of lesson.chapters) {
      expect(chapter.foundation?.[0]?.status).toBe("Bibliografia temática");
      for (const ref of chapter.references) expect(references.has(ref), ref).toBe(true);
      expect(chapter.passages?.length).toBeGreaterThan(0);
      for (const passage of chapter.passages ?? []) {
        expect(passage.ref.chapter).toBeLessThanOrEqual(books.get(passage.ref.bookId)!);
        expect(passage.ref.versificationSchemeId).toBe("scriptorium-bcv-1");
      }
      expect(chapter.deepening?.analysis.length).toBeGreaterThan(100);
      expect(chapter.deepening?.caseStudy).not.toBe(chapter.deepening?.reflection);
    }
  });
  it("cobre as oito doutrinas e conserva o conteúdo específico na projeção Android", () => {
    const content = buildStudyEditorial();
    for (const topic of [
      "grace",
      "justification",
      "sanctification",
      "redemption",
      "predestination",
      "regeneration",
      "freedom",
      "glorification",
    ]) {
      const chapter = content.chapters[`historic:${topic}`]!;
      expect(chapter, topic).toBeDefined();
      expect(chapter.passages?.length, topic).toBeGreaterThan(0);
      expect(chapter.deepening?.analysis, topic).toBe(
        HISTORIC_CHRISTIANITY_CHAPTERS.find((item) => item.id === `historic:${topic}`)!.deepening!
          .analysis,
      );
      expect(content.lessons[`study-guide:${id}`]!.chapterIds).toContain(chapter.id);
    }
  });
  it("retira Wesley dos fundamentos gerais sem apagar documentação das tradições", () => {
    for (const topic of [
      "topic:soteriology",
      "topic:justification",
      "topic:sanctification",
      "doctrine:election",
      "topic:pneumatology",
      "topic:eschatology",
    ]) {
      const lesson = lessonForTopic({ id: topic, title: topic })!;
      expect(lesson.chapters.flatMap((item) => item.references)).not.toContain("wesley");
      expect(lesson.chapters.flatMap((item) => item.references)).not.toContain("pentecostal");
    }
    const historical = lessonForTopic({ id: "tradition:wesleyan-methodist", title: "Metodismo" })!;
    expect(historical.chapters[0]!.references).toContain("wesley");
    const critical = HISTORIC_CHRISTIANITY_CHAPTERS.find((item) => item.id === "historic:finney")!;
    expect(critical.references).toContain("finney-regeneration");
    expect(
      LESSON_REFERENCES.find((item) => item.id === "finney-regeneration")!.perspective,
    ).toContain("Objeto de crítica");
  });
});
