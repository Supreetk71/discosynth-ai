import {
  classifyDocumentMetadata,
  CONFIDENTIALITY_LEVELS,
  DOCUMENT_CATEGORIES,
  type ConfidentialityLevel,
  type DocumentCategory,
  type LegalDocumentRecord,
} from './legalEngine.ts';

export interface CustomDocumentInput {
  Document_ID?: string;
  Document_Type: DocumentCategory;
  Sender?: string;
  Recipient?: string;
  Date?: string;
  Confidentiality?: ConfidentialityLevel;
  Keywords?: string;
  File_Size_KB?: number;
  Case_Related: boolean;
  Privilege_Flag: boolean;
}

const VALID_TYPES = new Set<string>(DOCUMENT_CATEGORIES.map((c) => c.name));
const VALID_CONF = new Set<string>(CONFIDENTIALITY_LEVELS);

export function generateNextDocumentId(existingIds: Set<string>, prefix = 'DOC'): string {
  let maxNum = 0;
  for (const id of existingIds) {
    const match = id.match(/(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  let candidateNum = maxNum + 1;
  let candidate = `${prefix}-${String(candidateNum).padStart(4, '0')}`;
  while (existingIds.has(candidate.toUpperCase())) {
    candidateNum++;
    candidate = `${prefix}-${String(candidateNum).padStart(4, '0')}`;
  }
  existingIds.add(candidate.toUpperCase());
  return candidate;
}

function normalizeBoolean(value: unknown, fallback = false): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (typeof value === 'string') {
    const v = value.trim().toLowerCase();
    if (v === 'true' || v === '1' || v === 'yes') return true;
    if (v === 'false' || v === '0' || v === 'no') return false;
  }
  return fallback;
}

function normalizeDocType(value: unknown): DocumentCategory {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (VALID_TYPES.has(trimmed)) return trimmed as DocumentCategory;
    const match = DOCUMENT_CATEGORIES.find(
      (c) => c.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (match) return match.name;
  }
  return 'Contract';
}

function normalizeConfidentiality(value: unknown): ConfidentialityLevel {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (VALID_CONF.has(trimmed)) return trimmed as ConfidentialityLevel;
    const match = CONFIDENTIALITY_LEVELS.find(
      (l) => l.toLowerCase() === trimmed.toLowerCase()
    );
    if (match) return match;
  }
  return 'Medium';
}

function normalizeIsoDate(value: unknown): string {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    return value.trim();
  }
  if (typeof value === 'string' && value.trim()) {
    const parsed = new Date(value.trim());
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString().slice(0, 10);
    }
  }
  return new Date().toISOString().slice(0, 10);
}

export function normalizeCustomRecord(
  input: Partial<CustomDocumentInput> & Record<string, unknown>,
  existingIds: Set<string>
): LegalDocumentRecord {
  const docType = normalizeDocType(input.Document_Type ?? input.documentType ?? input.type);
  const caseRelated = normalizeBoolean(input.Case_Related ?? input.caseRelated, true);
  const rawPrivilege = normalizeBoolean(input.Privilege_Flag ?? input.privilegeFlag, false);
  const privilegeFlag = docType === 'Email' ? rawPrivilege : false;

  const requestedId = String(input.Document_ID ?? input.documentId ?? '').trim();
  const docId =
    requestedId && !existingIds.has(requestedId.toUpperCase())
      ? (() => {
          existingIds.add(requestedId.toUpperCase());
          return requestedId;
        })()
      : generateNextDocumentId(existingIds, 'DOC');

  const sender = String(input.Sender ?? input.sender ?? '').trim() || 'intake.user@discosynth.local';
  const recipient =
    String(input.Recipient ?? input.recipient ?? '').trim() || 'legal.review@discosynth.local';
  const date = normalizeIsoDate(input.Date ?? input.date);
  const confidentiality = normalizeConfidentiality(input.Confidentiality ?? input.confidentiality);

  const catConfig = DOCUMENT_CATEGORIES.find((c) => c.name === docType) || DOCUMENT_CATEGORIES[0];
  const keywords =
    String(input.Keywords ?? input.keywords ?? '').trim() ||
    catConfig.keywords.slice(0, 3).join(', ');

  const rawSize = Number(input.File_Size_KB ?? input.fileSizeKb ?? 250);
  const fileSizeKb =
    Number.isFinite(rawSize) && rawSize > 0 ? Math.max(1, Math.round(rawSize)) : 250;

  const scored = classifyDocumentMetadata({
    Document_Type: docType,
    Case_Related: caseRelated,
    Privilege_Flag: privilegeFlag,
  });

  return {
    Document_ID: docId,
    Document_Type: docType,
    Sender: sender,
    Recipient: recipient,
    Date: date,
    Confidentiality: confidentiality,
    Keywords: keywords,
    File_Size_KB: fileSizeKb,
    Case_Related: caseRelated,
    Privilege_Flag: privilegeFlag,
    Classification: scored.classification,
    Relevance_Score: scored.finalScore,
  };
}

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

export function parseCsvDatasetText(csvText: string): Partial<CustomDocumentInput>[] {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((l) => l.trim().length > 0);

  if (lines.length < 2) {
    throw new Error('CSV file must include a header row and at least one document row.');
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.replace(/^\uFEFF/, '').trim());
  const rows: Partial<CustomDocumentInput>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = parseCsvLine(lines[i]);
    if (values.every((v) => !v)) continue;
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      if (h) obj[h] = values[idx] ?? '';
    });
    rows.push(obj as Partial<CustomDocumentInput>);
  }

  if (rows.length === 0) {
    throw new Error('No data rows found in CSV file.');
  }
  return rows;
}

export function parseJsonDatasetText(jsonText: string): Partial<CustomDocumentInput>[] {
  const parsed = JSON.parse(jsonText) as unknown;
  const arr = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { records?: unknown[] }).records)
    ? (parsed as { records: unknown[] }).records
    : null;

  if (!arr || arr.length === 0) {
    throw new Error('JSON must be a non-empty array of document objects (or { "records": [...] }).');
  }
  return arr as Partial<CustomDocumentInput>[];
}

export function extractMetadataFromUploadedFile(params: {
  fileName: string;
  sizeBytes: number;
  textContent?: string;
  lastModified?: number;
}): CustomDocumentInput & { File_Name: string } {
  const lowerName = params.fileName.toLowerCase();
  const content = (params.textContent || '').slice(0, 20000);
  const combined = `${params.fileName}\n${content}`.toLowerCase();

  let detectedType: DocumentCategory = 'Contract';
  if (lowerName.endsWith('.eml') || /\b(from:|to:|subject:|cc:)\b/i.test(content)) {
    detectedType = 'Email';
  } else if (/\b(motion|subpoena|docket|affidavit|plaintiff|defendant|court|injunction|deposition)\b/.test(combined)) {
    detectedType = 'Court Filing';
  } else if (/\b(exhibit|forensic|chain-of-custody|witness|transcript|artifact|evidence)\b/.test(combined)) {
    detectedType = 'Evidence';
  } else if (/\b(cease-and-desist|cease and desist|notice|demand|statutory|violation|infringement)\b/.test(combined)) {
    detectedType = 'Legal Notice';
  } else if (/\b(invoice|ledger|audit|escrow|disbursement|financial|payroll|valuation|tax)\b/.test(combined)) {
    detectedType = 'Financial Record';
  } else if (/\b(contract|agreement|nda|indemnity|liability|termination|arbitration|warranty)\b/.test(combined)) {
    detectedType = 'Contract';
  }

  const emailMatches = content.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
  const fromMatch = content.match(/^from:\s*(.+)$/im);
  const toMatch = content.match(/^to:\s*(.+)$/im);

  const sender =
    fromMatch?.[1]?.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/)?.[0] ||
    emailMatches[0] ||
    'uploaded.sender@client-intake.local';
  const recipient =
    toMatch?.[1]?.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/)?.[0] ||
    emailMatches[1] ||
    'ediscovery.review@counsel.local';

  const catConfig = DOCUMENT_CATEGORIES.find((c) => c.name === detectedType) || DOCUMENT_CATEGORIES[0];
  const matchedKeywords = catConfig.keywords.filter((kw) => combined.includes(kw.toLowerCase()));
  const finalKeywords =
    matchedKeywords.length >= 2
      ? matchedKeywords.slice(0, 4).join(', ')
      : [params.fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '), ...catConfig.keywords.slice(0, 2)].join(', ');

  const confidentiality: ConfidentialityLevel =
    /\b(strictly confidential|top secret|attorney-client|privileged|restricted)\b/.test(combined)
      ? 'High'
      : /\b(confidential|internal|nda|private)\b/.test(combined)
      ? 'Medium'
      : 'Low';

  const privilegeFlag =
    detectedType === 'Email' &&
    /\b(privileged|attorney-client|work product|legal counsel|without prejudice)\b/.test(combined);

  const caseRelated =
    /\b(case|matter|dispute|claim|litigation|discovery|lawsuit|breach|settlement|exhibit|court|contract)\b/.test(
      combined
    ) || detectedType !== 'Email';

  const date = params.lastModified
    ? new Date(params.lastModified).toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10);

  return {
    File_Name: params.fileName,
    Document_Type: detectedType,
    Sender: sender,
    Recipient: recipient,
    Date: date,
    Confidentiality: confidentiality,
    Keywords: finalKeywords,
    File_Size_KB: Math.max(1, Math.round(params.sizeBytes / 1024)),
    Case_Related: caseRelated,
    Privilege_Flag: privilegeFlag,
  };
}
