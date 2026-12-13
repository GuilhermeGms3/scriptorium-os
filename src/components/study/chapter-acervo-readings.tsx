import { useWorkspaceQuery } from "../../hooks/use-workspace-query";
import { loadCuratedTopicReadings } from "../../lib/application/curated-topic-readings";
import { useSourceReader } from "./source-reader-context";
import { PageTranslation } from "../library/page-translation";
import { Button } from "../ui/button";

/** Exact edition/page intervals; missing books never receive substitute quotations. */
export function ChapterAcervoReadings({
  topicId,
  readingIds,
}: {
  topicId: string;
  readingIds: readonly string[];
}) {
  const open = useSourceReader();
  const query = useWorkspaceQuery(
    ["chapter-acervo-readings", topicId, readingIds],
    () => loadCuratedTopicReadings(topicId),
    { refreshOnKnowledgeChange: true },
  );
  if (query.isPending) return <p role="status">Conferindo os trechos do seu acervo…</p>;
  if (query.isError)
    return (
      <p role="alert">
        Não foi possível consultar as leituras.{" "}
        <button className="underline" onClick={() => void query.refetch()}>
          Tentar novamente
        </button>
      </p>
    );
  const items = query.data.items.filter((item) =>
    readingIds.includes(item.id.replace(/^selected:/, "")),
  );
  return (
    <section
      aria-label="Trechos do acervo para esta lição"
      className="my-8 space-y-6 border-t border-border pt-6"
    >
      <h3 className="text-lg font-semibold">Leia nas fontes do seu acervo</h3>
      {query.data.warnings.map((warning) => (
        <p key={warning} role="status" className="text-sm text-muted-foreground">
          {warning}
        </p>
      ))}
      {items.length < readingIds.length && (
        <p className="text-sm text-muted-foreground">
          {items.length} de {readingIds.length} leituras disponíveis nesta instalação. As demais
          exigem a edição e a extração correspondentes.
        </p>
      )}
      {items.map((reading) => (
        <article key={reading.id} className="space-y-3">
          <p className="meta-label">{reading.locator}</p>
          <h4 className="font-semibold">{reading.title}</h4>
          <blockquote className="whitespace-pre-wrap border-l-2 border-primary/40 pl-4 text-sm leading-7">
            {reading.excerpt}
          </blockquote>
          <p className="text-sm leading-6 text-muted-foreground">{reading.guidance}</p>
          <Button
            variant="outline"
            onClick={() =>
              open({
                source: reading.source,
                excerpt: reading.excerpt,
                context: reading.guidance,
                links: [{ kind: "concept", target: topicId, label: "Estudo de origem" }],
              })
            }
          >
            Abrir trecho e contexto na obra
          </Button>
          {reading.language && (
            <PageTranslation
              id={reading.id}
              text={reading.excerpt}
              language={reading.language}
              sourceKind="private-segment"
            />
          )}
        </article>
      ))}
    </section>
  );
}
