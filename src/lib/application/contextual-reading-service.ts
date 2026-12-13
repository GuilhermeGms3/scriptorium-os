import { ContextualReadingPackageSchema } from "../domain/contextual-reading";
import { KnowledgeProposalPayloadSchema } from "../domain/document-knowledge";
import { DEFAULT_BIBLICAL_VERSIFICATION } from "../domain/text-identity";
import { PrivateDocumentRepository } from "../repositories/private-document-repository";
import { ScriptureRepository } from "../repositories/scripture-repository";
import {
  getWorkspaceDatabase,
  type WorkspaceDatabase,
} from "../workspace-runtime/workspace-database";
import { notifyKnowledgeMutation } from "../workspace-runtime/workspace-events";
import { sha256Hex } from "../workspace-runtime/secure-context";
import { parseBiblicalReferences } from "../semantic-engine/biblical-reference-parser";

async function digest(value: string) {
  return sha256Hex(value, { operation: "A leitura contextual" });
}

/** Ignore whitespace differences between PDF extractors, never punctuation, words or accents. */
export function locateReadingQuote(text: string, quote: string): [number, number] {
  const positions: number[] = [];
  let compact = "";
  for (let i = 0; i < text.length; i++) {
    if (!/\s/u.test(text[i]!)) {
      compact += text[i];
      positions.push(i);
    }
  }
  const wanted = quote.replace(/\s/gu, "");
  if (!wanted) throw new Error("Evidência vazia: informe um trecho da página.");
  const start = compact.indexOf(wanted);
  if (start < 0)
    throw new Error("Evidência não encontrada na página original. Nenhuma ligação foi gravada.");
  if (compact.indexOf(wanted, start + 1) >= 0)
    throw new Error("Evidência ambígua na página: amplie o trecho.");
  return [positions[start]!, positions[start + wanted.length - 1]! + 1];
}

export const ContextualReadingService = {
  async importJson(raw: string, database?: WorkspaceDatabase) {
    if (new TextEncoder().encode(raw).byteLength > 4 * 1024 * 1024)
      throw new Error("Lote excede 4 MiB.");
    const batch = ContextualReadingPackageSchema.parse(JSON.parse(raw) as unknown);
    const db = database ?? (await getWorkspaceDatabase());
    if (!database && db.persistence === "memory")
      throw new Error("Importação exige workspace persistente. Verifique a origem do navegador.");
    const statements: Parameters<WorkspaceDatabase["transaction"]>[0] = [];
    const ordinals = new Map<string, number>();
    const ids = new Set<string>();
    const plannedUnits = new Map<string, string>();
    let reused = 0;
    for (const note of batch.notes) {
      const literal = note.analysis.mode === "source-excerpt";
      if (
        note.referenceRole === "proof-text" &&
        (note.relationType !== "cites" ||
          !["catechism", "confession", "theological-treatise"].includes(
            note.analysis.sourceContext?.kind ?? "",
          ))
      )
        throw new Error("Texto-prova exige citação e contexto confessional explícito.");
      if (!literal && note.analysis.summary.length > 3000)
        throw new Error("Síntese editorial excede 3000 caracteres.");
      const method = literal
        ? `deterministic-source-commentary:v1:${batch.analyst}`
        : `assistant-contextual-reading:v1:${batch.analyst}`;
      for (const target of [note.passage, ...note.additionalPassages]) {
        const book = ScriptureRepository.getBook(target.bookId);
        if (
          !book ||
          (target.chapter !== undefined && target.chapter > book.chapters) ||
          target.versificationSchemeId !== DEFAULT_BIBLICAL_VERSIFICATION ||
          (target.workId && target.workId !== `work:${target.bookId}`)
        )
          throw new Error("Destino ou esquema não suportado neste lote contextual.");
        if (literal && ((target.verseStart ?? 1) > 500 || (target.verseEnd ?? 1) > 500))
          throw new Error("Destino fora dos limites do extrator de comentários bíblicos.");
      }
      if (
        (note.relationScope === "book") !== (note.passage.chapter === undefined) ||
        (note.relationScope === "chapter" && note.passage.verseStart !== undefined) ||
        (["verse", "range", "pericope"].includes(note.relationScope) &&
          note.passage.verseStart === undefined)
      )
        throw new Error("Alcance incompatível com o endereço da nota.");
      const document = await PrivateDocumentRepository.findByChecksum(note.sourceChecksum, db);
      if (!document)
        throw new Error(`Fonte ${note.sourceChecksum.slice(0, 12)} não instalada neste workspace.`);
      const running = await db.query(
        `SELECT 1 FROM document_knowledge_indexes WHERE document_id=? AND status='processing'
        UNION ALL SELECT 1 FROM pipeline_jobs WHERE document_id=? AND status='running' LIMIT 1`,
        [document.id, document.id],
      );
      if (running.length)
        throw new Error("Pause o processamento da fonte antes de incorporar a leitura contextual.");
      const spans: {
        pageId: string;
        pageIndex: number;
        start: number;
        end: number;
        text: string;
      }[] = [];
      for (const fragment of note.fragments) {
        const page = await PrivateDocumentRepository.getPage(
          document.id,
          fragment.physicalPage - 1,
          db,
        );
        if (!page?.text)
          throw new Error(`Página ${fragment.physicalPage} sem texto na fonte ${document.title}.`);
        const [start, end] = locateReadingQuote(page.text, fragment.quote);
        spans.push({
          pageId: page.id,
          pageIndex: page.pageIndex,
          start,
          end,
          text: page.text.slice(start, end),
        });
      }
      const visual = note.analysis.sourceVisual;
      if (
        visual &&
        (!literal ||
          !spans.some(
            (span) =>
              span.pageIndex + 1 === visual.physicalPage &&
              span.text.replace(/\s/gu, "").includes(visual.caption.replace(/\s/gu, "")),
          ))
      )
        throw new Error("Ilustração exige legenda literal na página citada da própria fonte.");
      const seed = await digest(
        JSON.stringify({
          source: note.sourceChecksum,
          spans: spans.map(({ pageId, start, end }) => ({ pageId, start, end })),
          passage: note.passage,
          additional: note.additionalPassages,
        }),
      );
      const unitText = spans.map((s) => s.text).join(" ");
      if (literal && unitText.replace(/\s/gu, "") !== note.analysis.summary.replace(/\s/gu, ""))
        throw new Error(
          "Comentário original deve coincidir integralmente com a evidência da fonte.",
        );
      const proposalId = `${document.id}:contextual:${seed}`;
      if (note.supersedes) {
        const old = (
          await db.query(
            `SELECT p.document_id,p.payload_json,p.review_status,d.publication,d.audit_status,d.evidence_json FROM knowledge_proposals p JOIN pipeline_decisions d ON d.proposal_id=p.id WHERE p.id=?`,
            [note.supersedes.proposalId],
          )
        )[0];
        if (
          !old ||
          note.supersedes.proposalId === proposalId ||
          old["document_id"] !== document.id ||
          old["review_status"] !== "machine-proposed" ||
          old["audit_status"] !== "pending" ||
          (await digest(String(old["payload_json"]))) !== note.supersedes.payloadChecksum
        )
          throw new Error(
            "Substituição exige proposta automática pendente da mesma edição e payload original íntegro; revisões humanas são preservadas.",
          );
        const evidence: unknown = JSON.parse(String(old["evidence_json"]));
        if (!evidence || typeof evidence !== "object" || Array.isArray(evidence))
          throw new Error("Evidência da proposta substituída inválida.");
        const correction = {
          replacementId: proposalId,
          batchId: batch.batchId,
          reason: note.supersedes.reason,
          analyst: batch.analyst,
          at: batch.createdAt,
        };
        const updatedEvidence = JSON.stringify({ ...evidence, contextualCorrection: correction });
        if (old["publication"] !== "withheld" || old["evidence_json"] !== updatedEvidence)
          statements.push({
            sql: `UPDATE pipeline_decisions SET publication='withheld',evidence_json=?,updated_at=? WHERE proposal_id=? AND audit_status='pending' AND evidence_json=? AND EXISTS(SELECT 1 FROM knowledge_proposals p WHERE p.id=pipeline_decisions.proposal_id AND p.review_status='machine-proposed' AND p.payload_json=?)`,
            bind: [
              updatedEvidence,
              new Date().toISOString(),
              note.supersedes.proposalId,
              String(old["evidence_json"]),
              String(old["payload_json"]),
            ],
          });
      }
      if (ids.has(proposalId)) throw new Error("Lote contém a mesma nota duas vezes.");
      ids.add(proposalId);
      const previous = await db.query("SELECT payload_json FROM knowledge_proposals WHERE id=?", [
        proposalId,
      ]);
      if (previous.length) {
        const payload = KnowledgeProposalPayloadSchema.parse(
          JSON.parse(String(previous[0]?.["payload_json"])) as unknown,
        );
        if (
          payload.kind !== "passage-relation" ||
          JSON.stringify(payload.contextualAnalysis) !== JSON.stringify(note.analysis) ||
          payload.relationType !== (note.relationType ?? "discusses") ||
          payload.referenceRole !== note.referenceRole
        )
          throw new Error(
            "Nota já existe com outra análise. Use a revisão, sem sobrescrever seu histórico.",
          );
        reused++;
        continue;
      }
      // Reuse an equivalent single-span unit; distinct units may share source evidence.
      const spanKey = JSON.stringify(
        spans.map(({ pageId, start, end }) => ({ pageId, start, end })),
      );
      let unitId = plannedUnits.get(spanKey);
      if (!unitId && spans.length === 1) {
        const s = spans[0]!;
        const existing = await db.query(
          `SELECT s.unit_id FROM semantic_unit_spans s WHERE page_id=? AND start_offset=? AND end_offset=?
          AND (SELECT count(*) FROM semantic_unit_spans x WHERE x.unit_id=s.unit_id)=1`,
          [s.pageId, s.start, s.end],
        );
        unitId = existing[0] ? String(existing[0]["unit_id"]) : undefined;
      }
      if (!unitId) {
        unitId = `${document.id}:contextual-unit:${seed}`;
        if (!ordinals.has(document.id)) {
          const rows = await db.query(
            "SELECT coalesce(max(ordinal),-1)+1 n FROM semantic_units WHERE document_id=?",
            [document.id],
          );
          ordinals.set(document.id, Number(rows[0]?.["n"]));
        }
        const ordinal = ordinals.get(document.id)!;
        ordinals.set(document.id, ordinal + 1);
        statements.push({
          sql: `INSERT INTO semantic_units(id,document_id,unit_kind,ordinal,text_checksum,language,method) VALUES(?,?,?,?,?,?,?)`,
          bind: [
            unitId,
            document.id,
            note.analysis.sourceContext ? "paragraph" : "footnote",
            ordinal,
            await digest(unitText),
            document.language ?? "und",
            method,
          ],
        });
        spans.forEach((s, i) =>
          statements.push({
            sql: "INSERT INTO semantic_unit_spans(unit_id,page_id,page_index,start_offset,end_offset,ordinal) VALUES(?,?,?,?,?,?)",
            bind: [unitId!, s.pageId, s.pageIndex, s.start, s.end, i],
          }),
        );
      }
      plannedUnits.set(spanKey, unitId);
      const payload = KnowledgeProposalPayloadSchema.parse({
        kind: "passage-relation",
        rawReference: note.rawReference,
        relationType: note.relationType ?? "discusses",
        ...(note.referenceRole ? { referenceRole: note.referenceRole } : {}),
        relationScope: note.relationScope,
        passage: note.passage,
        additionalPassages: note.additionalPassages,
        contextualAnalysis: note.analysis,
        ...(literal
          ? {
              secondaryReferences: parseBiblicalReferences(unitText)
                .slice(0, 100)
                .map((reference) => ({
                  rawReference: reference.rawReference,
                  passage: {
                    workId: reference.workId,
                    bookId: reference.bookId,
                    chapter: reference.chapter,
                    ...(reference.verseStart === undefined
                      ? {}
                      : { verseStart: reference.verseStart }),
                    ...(reference.verseEnd === undefined ? {} : { verseEnd: reference.verseEnd }),
                    versificationSchemeId: DEFAULT_BIBLICAL_VERSIFICATION,
                  },
                  relationType: /(?:cf\.?|compare|comparar|veja|ver)\s*$/iu.test(
                    unitText.slice(Math.max(0, reference.startOffset - 30), reference.startOffset),
                  )
                    ? "comparison"
                    : "mention",
                })),
            }
          : {}),
      });
      const now = new Date().toISOString();
      statements.push({
        sql: `INSERT INTO knowledge_proposals(id,document_id,semantic_unit_id,proposal_kind,payload_json,method,confidence,review_status,created_at,updated_at)
        VALUES(?,?,?,'passage-relation',?,?,0,'machine-proposed',?,?)`,
        bind: [proposalId, document.id, unitId, JSON.stringify(payload), method, now, now],
      });
      statements.push({
        sql: `INSERT INTO pipeline_decisions(proposal_id,publication,origin,evidence_json,configuration_key,audit_status,updated_at)
        VALUES(?,'machine-visible',?,?,?,'pending',?)`,
        bind: [
          proposalId,
          literal ? "explicit" : "inferred",
          JSON.stringify({
            policy: literal
              ? "operator-calibrated-original-commentary-v1"
              : "operator-requested-contextual-reading-v1",
            batchId: batch.batchId,
            analyst: batch.analyst,
            coverage: batch.coverage,
            readAt: batch.createdAt,
            decisions: [{ rationale: note.analysis.rationale, evidenceQuote: unitText }],
          }),
          batch.batchId,
          now,
        ],
      });
      for (const domain of note.domains)
        statements.push({
          sql: `INSERT OR IGNORE INTO knowledge_proposals(id,document_id,semantic_unit_id,proposal_kind,payload_json,method,confidence,review_status,created_at,updated_at)
        VALUES(?,?,?,'topic-assignment',?,?,0,'machine-proposed',?,?)`,
          bind: [
            `${proposalId}:${domain}`,
            document.id,
            unitId,
            JSON.stringify({
              kind: "topic-assignment",
              domain,
              evidence: [note.analysis.rationale],
            }),
            method,
            now,
            now,
          ],
        });
    }
    // All pages and references were checked before the first write. A failed batch rolls back.
    await db.transaction(statements);
    notifyKnowledgeMutation();
    return {
      batchId: batch.batchId,
      imported: batch.notes.length - reused,
      reused,
      coverage: batch.coverage,
    };
  },
};
