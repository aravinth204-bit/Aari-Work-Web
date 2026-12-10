export interface BlouseMeasurements {
  frontNeck?: string;
  backNeck?: string;
  bust?: string;
  waist?: string;
  shoulder?: string;
  armHole?: string;
  sleeveLength?: string;
  sleeveRound?: string;
  blouseLength?: string;
}

type Field = keyof BlouseMeasurements;

/**
 * Label → field. Labels are matched against a whole "label: value" segment, so
 * "Sleeve Length" can never be read as the blouse "Length".
 */
const LABELS: [RegExp, Field][] = [
  [/^(?:bust|chest)(?:\s*\/\s*chest)?$/i, "bust"],
  [/^waist$/i, "waist"],
  [/^(?:blouse\s+)?length$/i, "blouseLength"],
  [/^front\s*neck(?:\s*deep)?$/i, "frontNeck"],
  [/^back\s*neck(?:\s*deep)?$/i, "backNeck"],
  [/^shoulder$/i, "shoulder"],
  [/^arm\s*hole$/i, "armHole"],
  [/^sleeve\s*(?:length|len)$/i, "sleeveLength"],
  [/^sleeve\s*(?:round|rnd)$/i, "sleeveRound"],
];

/** Display order, shared by the text format and the parser. */
const ORDER: [Field, string][] = [
  ["bust", "Bust"],
  ["waist", "Waist"],
  ["blouseLength", "Length"],
  ["frontNeck", "Front Neck"],
  ["backNeck", "Back Neck"],
  ["shoulder", "Shoulder"],
  ["armHole", "Arm Hole"],
  ["sleeveLength", "Sleeve Length"],
  ["sleeveRound", "Sleeve Round"],
];

// "Bust: 36"", "Waist = 30 in", "Front neck - 6.5”"
const SEGMENT = /^([a-z][a-z\s/]*?)\s*[:=-]\s*(\d+(?:\.\d+)?(?:\s+\d\/\d)?)\s*(?:"|”|''|in(?:ch(?:es)?)?\.?)?$/i;

function containsMeasurement(text: string): boolean {
  return text.split(/[•,;\n]/).some((piece) => {
    const m = SEGMENT.exec(piece.trim());
    return Boolean(m && fieldFor(m[1]));
  });
}

function fieldFor(label: string): Field | undefined {
  const clean = label.trim().replace(/\s+/g, " ");
  return LABELS.find(([re]) => re.test(clean))?.[1];
}

/**
 * Reads what `formatMeasurementsToText` wrote (and older free-text notes such
 * as "Front neck: 6.5", Chest: 36"") back into fields. Everything that is not a
 * recognised "label: number" pair is returned as notes, so saving again never
 * duplicates the measurements into the notes.
 */
export function parseMeasurements(raw?: string | null): { structured: BlouseMeasurements; rawNotes: string } {
  if (!raw || !raw.trim()) {
    return { structured: {}, rawNotes: "" };
  }

  const text = raw.trim();

  // Older JSON format
  if (text.startsWith("{") && text.endsWith("}")) {
    try {
      const parsed = JSON.parse(text);
      if (typeof parsed === "object" && parsed !== null) {
        const structured: BlouseMeasurements = {};
        for (const [field] of ORDER) {
          if (parsed[field]) structured[field] = String(parsed[field]);
        }
        return { structured, rawNotes: typeof parsed.rawNotes === "string" ? parsed.rawNotes : "" };
      }
    } catch {
      // not JSON after all: fall through to text parsing
    }
  }

  // Everything after the first "Notes:" is free text, kept exactly as written.
  const notesAt = text.search(/(?:^|\n)\s*Notes\s*:/i);
  const head = notesAt >= 0 ? text.slice(0, notesAt) : text;
  const explicitNotes = notesAt >= 0 ? text.slice(notesAt).replace(/^\s*Notes\s*:\s*/i, "").trim() : "";

  const structured: BlouseMeasurements = {};
  const leftovers: string[] = [];
  for (const piece of head.split(/[•,;\n]/)) {
    const segment = piece.trim();
    if (!segment) continue;
    const m = SEGMENT.exec(segment);
    const field = m ? fieldFor(m[1]) : undefined;
    if (m && field && !structured[field]) {
      structured[field] = m[2].trim();
    } else {
      leftovers.push(segment);
    }
  }

  // Earlier versions re-saved the whole text into "Notes:" on every save.
  // If the notes still hold measurement pairs, fold them back into fields.
  let notes = explicitNotes;
  if (notes && containsMeasurement(notes)) {
    const inner = parseMeasurements(notes);
    for (const [field] of ORDER) {
      if (!structured[field] && inner.structured[field]) structured[field] = inner.structured[field];
    }
    notes = inner.rawNotes;
  }

  const rawNotes = [leftovers.join(", "), notes].filter(Boolean).join("\n");
  return { structured, rawNotes };
}

export function formatMeasurementsToText(structured: BlouseMeasurements, notes?: string): string {
  const parts: string[] = [];
  for (const [field, label] of ORDER) {
    const value = structured[field]?.toString().trim();
    if (value) parts.push(`${label}: ${value}"`);
  }

  let res = parts.join(" • ");
  if (notes && notes.trim()) {
    res = res ? `${res}\nNotes: ${notes.trim()}` : notes.trim();
  }
  return res;
}
