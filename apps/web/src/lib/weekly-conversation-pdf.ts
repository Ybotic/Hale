import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import type { CareRecord, Conversation, PatientSpace } from "@hale/contracts";
import { clockLabel, dateLabel, localDate, shiftDate } from "@hale/contracts/time";
import type { WeeklyAiSummary } from "./weekly-summary-policy";

export type RepeatedQuestionPhrase = {
  phrase: string;
  occurrences: number;
  sources: Array<{ title: string; date: string }>;
};

export type WeeklyConversationReport = Pick<PatientSpace, "name" | "timezone" | "people" | "conversations" | "memories"> & {
  fromDay: string;
  throughDay: string;
  limited: boolean;
  demo?: boolean;
  careRecords?: CareRecord[];
  aiSummary: WeeklyAiSummary;
};

const pageWidth = 612;
const pageHeight = 792;
const margin = 46;
const contentWidth = pageWidth - margin * 2;
const colors = {
  ink: rgb(.1, .16, .12),
  muted: rgb(.36, .43, .38),
  green: rgb(.13, .31, .2),
  greenMid: rgb(.34, .55, .4),
  paleGreen: rgb(.91, .955, .92),
  paleGreen2: rgb(.97, .985, .97),
  warm: rgb(.99, .98, .95),
  line: rgb(.8, .87, .81),
  white: rgb(1, 1, 1),
};

function pdfSafeText(value: string, font: PDFFont) {
  let output = "";
  for (const character of value.normalize("NFC")) {
    const normalized = character
      .replace(/[“”]/g, "\"")
      .replace(/[‘’]/g, "'")
      .replace(/[–—]/g, "-")
      .replace(/…/g, "...");
    for (const part of normalized) {
      try {
        font.encodeText(part);
        output += part;
      } catch {
        output += " ";
      }
    }
  }
  return output.replace(/\s+/g, " ").trim();
}

function wrapText(text: string, font: PDFFont, size: number, width: number) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && font.widthOfTextAtSize(candidate, size) > width) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

function questionKey(text: string) {
  return text.normalize("NFKC").toLocaleLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
}

export function findRepeatedQuestionPhrases(conversations: readonly Conversation[], timezone: string): RepeatedQuestionPhrase[] {
  const phrases = new Map<string, { phrase: string; occurrences: number; sources: Map<string, { title: string; date: string }> }>();
  for (const conversation of conversations) {
    const date = localDate(conversation.startedAt, timezone);
    for (const turn of conversation.turns) {
      const phrase = turn.text.trim();
      const normalized = questionKey(phrase);
      const words = normalized.split(" ").filter(Boolean);
      const questionLike = /[?？]\s*$/.test(phrase) || /^(where|what|when|who|why|how|did|do|does|is|are|can|could|would)\b/i.test(normalized);
      if (!questionLike || words.length < 3 || normalized.length < 12) continue;
      const item = phrases.get(normalized) ?? { phrase, occurrences: 0, sources: new Map() };
      item.occurrences += 1;
      item.sources.set(conversation.id, { title: conversation.title, date });
      phrases.set(normalized, item);
    }
  }
  return [...phrases.values()]
    .filter((item) => item.occurrences > 1)
    .sort((a, b) => b.occurrences - a.occurrences || a.phrase.localeCompare(b.phrase))
    .slice(0, 6)
    .map((item) => ({ ...item, sources: [...item.sources.values()].sort((a, b) => a.date.localeCompare(b.date)) }));
}

export function buildDemoWeeklyAiSummary(space: Pick<PatientSpace, "conversations" | "memories">): WeeklyAiSummary {
  const turns = space.conversations.flatMap((conversation) => conversation.turns);
  const contextTurnIds = turns
    .filter((turn) => /appointment|asked|forget|forgot|memory|remember|train of thought|lost|plan/i.test(turn.text))
    .slice(0, 8)
    .map((turn) => turn.id);
  const highlights = space.memories.slice(0, 6).flatMap((memory) => memory.turnIds.length
    ? [{ title: memory.title, text: memory.text, turnIds: memory.turnIds }]
    : [],
  );
  const plans = space.memories.filter((memory) => memory.kind === "plan" && memory.turnIds.length).slice(0, 6).map((memory) => ({ text: memory.text, turnIds: memory.turnIds }));
  return {
    overview: {
      text: `Across this fictional pre-diagnostic memory-concern showcase, Chandler describes losing his place in a story, forgetting plans, and asking about an appointment more than once. Monica and friends offer notes and reminders, and Chandler plans to discuss his own observations at a primary-care visit. No diagnosis is recorded or inferred.`,
      turnIds: contextTurnIds.length ? contextTurnIds : highlights[0]?.turnIds ?? [],
    },
    highlights,
    plans,
  };
}

export async function buildWeeklyConversationPdf(report: WeeklyConversationReport) {
  const conversations = report.conversations.filter((conversation) => {
    const day = localDate(conversation.startedAt, report.timezone);
    return day >= report.fromDay && day <= report.throughDay;
  }).sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const days = Array.from({ length: 7 }, (_, index) => shiftDate(report.fromDay, index));
  const conversationsByDay = new Map(days.map((day) => [day, conversations.filter((conversation) => localDate(conversation.startedAt, report.timezone) === day)]));
  const transcriptTurns = conversations.reduce((count, conversation) => count + conversation.turns.length, 0);
  const daysWithTranscripts = days.filter((day) => (conversationsByDay.get(day) ?? []).some((conversation) => conversation.turns.length > 0)).length;
  const repeatedQuestions = findRepeatedQuestionPhrases(conversations, report.timezone);
  const peopleById = new Map(report.people.map((person) => [person.id, person.name]));
  const careRecords = (report.careRecords ?? [])
    .filter((record) => record.type === "appointment" || record.type === "medication")
    .sort((a, b) => (a.scheduledAt ?? 0) - (b.scheduledAt ?? 0));

  const document = await PDFDocument.create();
  document.setTitle(`Weekly conversation summary - ${report.fromDay} to ${report.throughDay}`);
  document.setAuthor("Hale");
  const regular = await document.embedFont(StandardFonts.Helvetica);
  const bold = await document.embedFont(StandardFonts.HelveticaBold);
  let page = document.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  const addPage = () => {
    page = document.addPage([pageWidth, pageHeight]);
    page.drawRectangle({ x: 0, y: pageHeight - 58, width: pageWidth, height: 58, color: colors.paleGreen2 });
    page.drawText("hale.", { x: margin, y: pageHeight - 37, size: 13, font: bold, color: colors.green });
    page.drawText("WEEKLY CONVERSATION SUMMARY", { x: margin + 46, y: pageHeight - 36, size: 8, font: bold, color: colors.muted });
    if (report.demo) {
      page.drawText("FICTIONAL DEMO", { x: pageWidth - margin - 84, y: pageHeight - 36, size: 7, font: bold, color: colors.green });
    }
    page.drawLine({ start: { x: margin, y: pageHeight - 58 }, end: { x: pageWidth - margin, y: pageHeight - 58 }, thickness: .7, color: colors.line });
    y = pageHeight - 82;
  };

  const ensureSpace = (height: number) => {
    if (y - height < margin + 28) addPage();
  };

  const drawParagraph = (text: string, options: { font?: PDFFont; size?: number; color?: ReturnType<typeof rgb>; x?: number; width?: number; lineHeight?: number; gapAfter?: number } = {}) => {
    const font = options.font ?? regular;
    const size = options.size ?? 10;
    const x = options.x ?? margin;
    const width = options.width ?? contentWidth;
    const lineHeight = options.lineHeight ?? size * 1.42;
    const safe = pdfSafeText(text, font);
    const lines = wrapText(safe, font, size, width);
    const blockHeight = lines.length * lineHeight + (options.gapAfter ?? 0);
    if (blockHeight < pageHeight - margin * 2 - 70) ensureSpace(blockHeight);
    for (const line of lines) {
      if (y - lineHeight < margin + 28) addPage();
      page.drawText(line, { x, y: y - size, size, font, color: options.color ?? colors.ink });
      y -= lineHeight;
    }
    y -= options.gapAfter ?? 0;
  };

  const drawCallout = (title: string, text: string) => {
    const lines = wrapText(pdfSafeText(text, regular), regular, 8.5, contentWidth - 34);
    const height = 28 + lines.length * 12;
    ensureSpace(height + 12);
    const bottom = y - height;
    page.drawRectangle({ x: margin, y: bottom, width: contentWidth, height, color: colors.paleGreen2, borderColor: colors.line, borderWidth: .7 });
    page.drawRectangle({ x: margin, y: bottom, width: 4, height, color: colors.greenMid });
    page.drawText(pdfSafeText(title.toUpperCase(), bold), { x: margin + 14, y: y - 15, size: 7.5, font: bold, color: colors.green });
    lines.forEach((line, index) => page.drawText(line, { x: margin + 14, y: y - 28 - index * 12, size: 8.5, font: regular, color: colors.ink }));
    y = bottom - 12;
  };

  const drawSection = (title: string, reserve = 68) => {
    ensureSpace(reserve + 28);
    y -= 2;
    page.drawText(pdfSafeText(title, bold), { x: margin, y: y - 13, size: 12, font: bold, color: colors.green });
    page.drawLine({ start: { x: margin, y: y - 20 }, end: { x: pageWidth - margin, y: y - 20 }, thickness: .55, color: colors.line });
    y -= 30;
  };

  page.drawRectangle({ x: 0, y: pageHeight - 184, width: pageWidth, height: 184, color: colors.paleGreen });
  page.drawRectangle({ x: 0, y: pageHeight - 184, width: 8, height: 184, color: colors.green });
  page.drawText("hale.", { x: margin, y: pageHeight - 52, size: 21, font: bold, color: colors.green });
  page.drawText("WEEKLY CONVERSATION SUMMARY", { x: margin, y: pageHeight - 80, size: 8.5, font: bold, color: colors.muted });
  const badge = report.demo ? "FICTIONAL DEMO" : "PRIVATE SUMMARY";
  const badgeWidth = bold.widthOfTextAtSize(badge, 7) + 18;
  page.drawRectangle({ x: pageWidth - margin - badgeWidth, y: pageHeight - 57, width: badgeWidth, height: 20, color: colors.green });
  page.drawText(badge, { x: pageWidth - margin - badgeWidth + 9, y: pageHeight - 50, size: 7, font: bold, color: colors.white });
  page.drawText(pdfSafeText(report.name, bold), { x: margin, y: pageHeight - 119, size: 22, font: bold, color: colors.ink });
  page.drawText(`${dateLabel(report.fromDay, { weekday: undefined })} - ${dateLabel(report.throughDay, { weekday: undefined })}`, { x: margin, y: pageHeight - 145, size: 9, font: regular, color: colors.muted });
  y = pageHeight - 207;
  drawParagraph("A week in conversation", { font: bold, size: 20, color: colors.ink, lineHeight: 25, gapAfter: 6 });
  drawCallout(
    report.demo ? "Context, not a diagnosis" : "A note on this summary",
    report.demo
      ? "Fictional pre-diagnostic memory-concern showcase. Chandler's reported moments of forgetting and repeated questions appear in the source conversations. No diagnosis is assigned or implied."
      : "This transcript-based report organizes explicit statements and plans. It does not assess a medical condition.",
  );

  const metricGap = 10;
  const metricWidth = (contentWidth - metricGap * 2) / 3;
  const metrics = [
    { value: String(conversations.length), label: "Conversations" },
    { value: String(daysWithTranscripts), label: "Days with transcripts" },
    { value: String(transcriptTurns), label: "Transcript turns" },
  ];
  const metricHeight = 54;
  ensureSpace(metricHeight + 12);
  const metricY = y - metricHeight;
  metrics.forEach((metric, index) => {
    const x = margin + index * (metricWidth + metricGap);
    page.drawRectangle({ x, y: metricY, width: metricWidth, height: metricHeight, color: colors.warm, borderColor: colors.line, borderWidth: .7 });
    page.drawText(metric.value, { x: x + 12, y: metricY + 31, size: 16, font: bold, color: colors.green });
    page.drawText(pdfSafeText(metric.label, regular), { x: x + 12, y: metricY + 13, size: 7.5, font: regular, color: colors.muted });
  });
  y = metricY - 20;

  drawSection("Conversation activity", 124);
  const chartHeight = 104;
  ensureSpace(chartHeight + 8);
  const chartY = y - chartHeight;
  page.drawRectangle({ x: margin, y: chartY, width: contentWidth, height: chartHeight, color: colors.paleGreen2, borderColor: colors.line, borderWidth: .7 });
  const chartLeft = margin + 18;
  const chartWidth = contentWidth - 36;
  const slotWidth = chartWidth / 7;
  const baseY = chartY + 30;
  page.drawLine({ start: { x: chartLeft, y: baseY }, end: { x: chartLeft + chartWidth, y: baseY }, thickness: .7, color: colors.line });
  const maxBarHeight = 42;
  const maxDailyCount = Math.max(1, ...days.map((day) => (conversationsByDay.get(day) ?? []).length));
  days.forEach((day, index) => {
    const count = (conversationsByDay.get(day) ?? []).length;
    const barWidth = Math.min(28, slotWidth * .44);
    const barHeight = count ? Math.max(5, maxBarHeight * count / maxDailyCount) : 2;
    const x = chartLeft + index * slotWidth + (slotWidth - barWidth) / 2;
    page.drawRectangle({ x, y: baseY, width: barWidth, height: barHeight, color: count ? colors.greenMid : colors.line });
    const countText = String(count);
    page.drawText(countText, { x: chartLeft + index * slotWidth + (slotWidth - regular.widthOfTextAtSize(countText, 8)) / 2, y: baseY + barHeight + 5, size: 8, font: regular, color: colors.muted });
    const label = pdfSafeText(dateLabel(day, { weekday: "short", month: "short", day: "numeric" }), regular);
    page.drawText(label, { x: chartLeft + index * slotWidth + (slotWidth - regular.widthOfTextAtSize(label, 7)) / 2, y: chartY + 11, size: 7, font: regular, color: colors.muted });
  });
  y = chartY - 18;

  const turnSources = new Map<string, { title: string; date: string }>();
  for (const conversation of conversations) {
    const date = localDate(conversation.startedAt, report.timezone);
    for (const turn of conversation.turns) turnSources.set(turn.id, { title: conversation.title, date });
  }
  const sourceLine = (turnIds: string[]) => {
    const sources = [...new Map(turnIds.flatMap((id) => {
      const source = turnSources.get(id);
      return source ? [[`${source.date}:${source.title}`, `${dateLabel(source.date, { weekday: "short", month: "short", day: "numeric" })} · ${source.title}`] as const] : [];
    })).values()];
    if (sources.length) drawParagraph(`Sources: ${sources.join("; ")}`, { size: 7.5, color: colors.muted, x: margin + 10, width: contentWidth - 10, gapAfter: 8 });
  };

  drawSection("Weekly summary", 80);
  drawParagraph(report.aiSummary.overview.text, { size: 9.5, color: colors.ink, lineHeight: 13, gapAfter: 3 });
  sourceLine(report.aiSummary.overview.turnIds);

  drawSection("Repeated question wording", 86);
  drawParagraph("Exact wording that appears more than once is listed with its source conversations. Repetition is a transcript observation, not an explanation or diagnosis.", { size: 8.5, color: colors.muted, lineHeight: 11.5, gapAfter: 4 });
  if (repeatedQuestions.length) {
    for (const item of repeatedQuestions) {
      drawParagraph(`“${item.phrase}”`, { font: bold, size: 9.5, color: colors.green, gapAfter: 2 });
      drawParagraph(`Appears ${item.occurrences} times · ${item.sources.map((source) => `${dateLabel(source.date, { weekday: undefined })}: ${source.title}`).join("; ")}`, { size: 7.5, color: colors.muted, gapAfter: 7 });
    }
  } else {
    drawParagraph("No exact repeated question wording was found across the included transcript turns.", { size: 8.5, color: colors.muted, gapAfter: 8 });
  }

  if (report.aiSummary.highlights.length) {
    drawSection("Highlights", 74);
    for (const highlight of report.aiSummary.highlights) {
      ensureSpace(54);
      drawParagraph(highlight.title, { font: bold, size: 9.5, color: colors.green, gapAfter: 2 });
      drawParagraph(highlight.text, { size: 8.5, color: colors.ink, lineHeight: 11.5, gapAfter: 2 });
      sourceLine(highlight.turnIds);
    }
  }

  if (report.aiSummary.plans.length) {
    drawSection("Plans mentioned", 74);
    for (const plan of report.aiSummary.plans) {
      ensureSpace(48);
      drawParagraph(plan.text, { size: 8.5, color: colors.ink, lineHeight: 11.5, gapAfter: 2 });
      sourceLine(plan.turnIds);
    }
  }

  if (careRecords.length) {
    drawSection("Appointments and health-record notes", 86);
    drawParagraph("Static fictional showcase records. Appointment plans and medication notes are included as entered; no diagnosis or medication dose is inferred.", { size: 8, color: colors.muted, lineHeight: 11, gapAfter: 7 });
    for (const item of careRecords) {
      const kind = item.type === "appointment" ? "APPOINTMENT" : "MEDICATION NOTE";
      const when = item.scheduledAt !== null
        ? dateLabel(localDate(item.scheduledAt, report.timezone), { weekday: "short", month: "short", day: "numeric" })
        : "Date not set";
      const titleLines = wrapText(pdfSafeText(item.title, bold), bold, 9, contentWidth - 28);
      const detailLines = wrapText(pdfSafeText(item.details, regular), regular, 8, contentWidth - 28);
      const cardHeight = 27 + titleLines.length * 11 + detailLines.length * 10;
      ensureSpace(cardHeight + 8);
      const bottom = y - cardHeight;
      page.drawRectangle({ x: margin, y: bottom, width: contentWidth, height: cardHeight, color: colors.warm, borderColor: colors.line, borderWidth: .6 });
      page.drawRectangle({ x: margin, y: bottom, width: 3, height: cardHeight, color: colors.greenMid });
      page.drawText(`${kind}  /  ${pdfSafeText(when, regular)}`, { x: margin + 12, y: y - 12, size: 7, font: bold, color: colors.muted });
      let cardY = y - 25;
      for (const line of titleLines) {
        page.drawText(line, { x: margin + 12, y: cardY - 9, size: 9, font: bold, color: colors.green });
        cardY -= 11;
      }
      cardY -= 2;
      for (const line of detailLines) {
        page.drawText(line, { x: margin + 12, y: cardY - 8, size: 8, font: regular, color: colors.ink });
        cardY -= 10;
      }
      y = bottom - 8;
    }
  }

  drawSection("Conversation excerpts", 70);
  const withTurns = conversations.filter((conversation) => conversation.turns.length > 0);
  if (!withTurns.length) {
    drawParagraph("There are no transcript turns available for this date range yet.", { size: 9, color: colors.muted });
  }
  for (const conversation of withTurns) {
    const day = localDate(conversation.startedAt, report.timezone);
    ensureSpace(70);
    drawParagraph(`${dateLabel(day, { weekday: "short", month: "short", day: "numeric" })}  /  ${conversation.title}`, { font: bold, size: 9.5, color: colors.green, gapAfter: 2 });
    const excerpts = conversation.turns.slice(0, 2);
    for (const turn of excerpts) {
      const speaker = turn.personId ? peopleById.get(turn.personId) ?? "Identified speaker" : turn.uncertain ? "Unidentified speaker" : "Speaker";
      const clock = clockLabel(new Date(new Date(conversation.startedAt).getTime() + turn.start * 1000).toISOString(), report.timezone);
      drawParagraph(`${speaker} · ${clock}: “${turn.text.slice(0, 260)}${turn.text.length > 260 ? "…" : ""}”`, { size: 8, color: colors.ink, x: margin + 10, width: contentWidth - 10, lineHeight: 11, gapAfter: 3 });
    }
    y -= 5;
  }

  if (report.limited) {
    drawParagraph("This report reached the available transcript limit. Some conversations may not be included.", { size: 8, color: colors.muted, gapAfter: 6 });
  }
  for (const [index, reportPage] of document.getPages().entries()) {
    reportPage.drawLine({ start: { x: margin, y: 34 }, end: { x: pageWidth - margin, y: 34 }, thickness: .6, color: colors.line });
    reportPage.drawText(report.demo
      ? "Fictional demo · No diagnosis assigned · Review source conversations for context"
      : "Transcript-based summary · Review the original conversation for context", { x: margin, y: 20, size: 7, font: regular, color: colors.muted });
    const pageLabel = `Page ${index + 1} of ${document.getPageCount()}`;
    reportPage.drawText(pageLabel, { x: pageWidth - margin - regular.widthOfTextAtSize(pageLabel, 7), y: 20, size: 7, font: regular, color: colors.muted });
  }
  return await document.save();
}
