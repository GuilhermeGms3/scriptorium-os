import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { CourseSectionView } from "./course-section-view";
import { guideCourse } from "../../lib/content/study-courses/guide-course";

it("retains every comparative paragraph and citation behind a closed disclosure", () => {
  const course = guideCourse("cristianismo-historico")!;
  for (const lesson of course.modules[0]!.lessons) {
    const comparison = lesson.sections.find((section) => section.collapsible)!;
    const html = renderToStaticMarkup(
      createElement(CourseSectionView, {
        section: comparison,
        references: course.references,
        roleLabel: "Discussão",
      }),
    );
    expect(html).toMatch(/^<details[^>]*>/);
    expect(html.split(">")[0]).not.toMatch(/\bopen(?:=|\s|$)/);
    expect(html).toContain("Comparar interpretações");
    for (const paragraph of comparison.paragraphs)
      expect(html).toContain(
        paragraph.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("'", "&#x27;"),
      );
    for (const id of comparison.references)
      expect(html).toContain(
        course.references.find((ref) => ref.id === id)!.url.replaceAll("&", "&amp;"),
      );
  }
});
