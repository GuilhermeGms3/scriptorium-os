import { useWorkspaceQuery } from "../../hooks/use-workspace-query";
import { loadCuratedTopicReadings } from "../../lib/application/curated-topic-readings";
import { useSourceReader } from "./source-reader-context";
import { PageTranslation } from "../library/page-translation";
import { Button } from "../ui/button";
import { useState } from "react";
import type { TopicReading } from "../../lib/application/study-topic-service";

function AcervoReference({ reading, topicId }: { reading: TopicReading; topicId: string }) {
  const open = useSourceReader();
  const [expanded, setExpanded] = useState(false);
  return (
    <details
      className="border-b border-border/60 py-3 last:border-0"
      onToggle={(event) => setExpanded(event.currentTarget.open)}
    >
      <summary className="cursor-pointer text-sm leading-6 text-primary marker:text-muted-foreground">
        <span className="mr-2 text-muted-foreground">Conferir na fonte</span>
        <span className="underline decoration-primary/30 underline-offset-4" title={reading.title}>
          {reading.locator.replace(/p\. física /u, "p. ")}
        </span>
      </summary>
      <div className="mt-4 space-y-4 pl-4">
        <p className="text-xs text-muted-foreground">Trecho original · {reading.title}</p>
        <blockquote className="whitespace-pre-wrap border-l-2 border-primary/30 pl-4 text-sm leading-7">
          {reading.excerpt}
        </blockquote>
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
          Abrir contexto e anotar
        </Button>
        {expanded && reading.language && (
          <PageTranslation
            id={reading.id}
            text={reading.excerpt}
            language={reading.language}
            sourceKind="private-segment"
          />
        )}
        <details className="text-xs leading-6 text-muted-foreground">
          <summary className="cursor-pointer">Por que esta leitura foi ligada</summary>
          <p className="mt-2">{reading.guidance}</p>
        </details>
      </div>
    </details>
  );
}

/** Exact edition/page intervals; missing books never receive substitute quotations. */
export function ChapterAcervoReadings({
  topicId,
  readingIds,
}: {
  topicId: string;
  readingIds: readonly string[];
}) {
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
      className="my-6 border-t border-border pt-4"
    >
      <h3 className="mb-2 text-sm font-medium text-muted-foreground">
        Fontes do acervo · {items.length}
      </h3>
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
        <AcervoReference key={reading.id} reading={reading} topicId={topicId} />
      ))}
    </section>
  );
}
