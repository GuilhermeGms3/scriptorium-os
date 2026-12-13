import type { CourseReference, CourseSection } from "../../lib/domain/study-course";

export function CourseSectionView({
  section,
  references,
  roleLabel,
}: {
  section: CourseSection;
  references: readonly CourseReference[];
  roleLabel: string;
}) {
  const body = (
    <>
      {section.paragraphs.map((paragraph, i) => (
        <p key={i}>{paragraph}</p>
      ))}
      {section.references.length > 0 && (
        <details className="course-citations">
          <summary>Referências desta explicação</summary>
          <ul>
            {section.references
              .map((id) => references.find((ref) => ref.id === id))
              .filter((ref) => ref !== undefined)
              .map((ref) => (
                <li key={ref.id}>
                  <a href={ref.url} target="_blank" rel="noreferrer">
                    {ref.title} ↗
                  </a>
                  <small>{ref.perspective}</small>
                </li>
              ))}
          </ul>
        </details>
      )}
    </>
  );
  const className = `course-section course-section-${section.kind}`;
  return section.collapsible ? (
    <details className={className}>
      <summary className="cursor-pointer text-sm font-medium">{section.title}</summary>
      {body}
    </details>
  ) : (
    <section className={className}>
      <p className="course-role">{roleLabel}</p>
      <h3>{section.title}</h3>
      {body}
    </section>
  );
}
