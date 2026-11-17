/** Minimal RFC-4180 style CSV parser + menu-row validation (no dependencies). */

export interface ParsedMenuRow {
  /** 1-based line number in the source file (header = line 1). */
  line: number;
  category: string;
  name: string;
  price: number;
  description: string;
  prepTime: string;
  spice: string;
  errors: string[];
}

export interface CsvParseResult {
  rows: ParsedMenuRow[];
  /** File-level problem (empty file, missing columns, ...). */
  fatal?: string;
  headerDetected: boolean;
}

export const MAX_CSV_BYTES = 2 * 1024 * 1024;
export const MAX_CSV_ROWS = 2000;

export const SAMPLE_CSV =
  'Category,Name,Price,Description,PrepTime,SpiceLevel\r\n' +
  'Signature Karahi & BBQ,Chicken White Karahi,1950,"Creamy white karahi with green chilies, ginger & black pepper",20 mins,Mild\r\n' +
  'Burgers & Fast Food,Crispy Zinger Burger,690,Hand-breaded fried chicken fillet with slaw & house sauce,12 mins,Medium Spicy\r\n' +
  'Rice & Biryani,Mutton Pulao,1150,"Slow-cooked yakhni pulao, served with raita",25 mins,Mild\r\n' +
  'Beverages & Desserts,Mango Lassi,320,Thick chilled yogurt & Sindhri mango blend,5 mins,None\r\n' +
  'Beverages & Desserts,Gulab Jamun (2 Pcs),280,Warm milk-solid dumplings in cardamom syrup,5 mins,None\r\n';

function detectDelimiter(text: string): string {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? '';
  let best = ',';
  let bestCount = -1;
  for (const d of [',', ';', '\t']) {
    let inQuotes = false;
    let count = 0;
    for (const ch of firstLine) {
      if (ch === '"') inQuotes = !inQuotes;
      else if (ch === d && !inQuotes) count += 1;
    }
    if (count > bestCount) {
      best = d;
      bestCount = count;
    }
  }
  return best;
}

/** Parses CSV text into rows of cells; handles quotes, escaped quotes, CRLF and BOM. */
export function parseCsv(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, '');
  const delimiter = detectDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

const HEADER_ALIASES: Record<string, string[]> = {
  category: ['category', 'cat', 'section', 'group'],
  name: ['name', 'dish', 'dishname', 'item', 'itemname'],
  price: ['price', 'rate', 'amount', 'cost'],
  description: ['description', 'desc', 'details'],
  preptime: ['preptime', 'preparationtime', 'prep', 'cooktime'],
  spice: ['spicelevel', 'spice', 'heat'],
};

type Field = keyof typeof HEADER_ALIASES;

const DEFAULT_ORDER: Field[] = ['category', 'name', 'price', 'description', 'preptime', 'spice'];

function mapHeader(cells: string[]): Partial<Record<Field, number>> | null {
  const map: Partial<Record<Field, number>> = {};
  cells.forEach((c, idx) => {
    const key = norm(c);
    (Object.keys(HEADER_ALIASES) as Field[]).forEach((field) => {
      if (map[field] === undefined && HEADER_ALIASES[field].includes(key)) map[field] = idx;
    });
  });
  return map.name !== undefined && map.price !== undefined ? map : null;
}

function normalizePrepTime(raw: string): string {
  const v = raw.trim();
  if (!v) return '15 mins';
  if (/^\d+(\.\d+)?$/.test(v)) return `${v} mins`;
  return v.slice(0, 20);
}

export function parseMenuCsv(text: string): CsvParseResult {
  if (!text.trim()) return { rows: [], fatal: 'The file is empty.', headerDetected: false };

  const table = parseCsv(text);
  if (table.length === 0) return { rows: [], fatal: 'No rows found.', headerDetected: false };

  const header = mapHeader(table[0]);
  const columns: Partial<Record<Field, number>> =
    header ?? Object.fromEntries(DEFAULT_ORDER.map((f, i) => [f, i]));
  const dataRows = header ? table.slice(1) : table;
  const firstLine = header ? 2 : 1;

  if (dataRows.length === 0) {
    return { rows: [], fatal: 'The file has a header but no data rows.', headerDetected: !!header };
  }
  if (dataRows.length > MAX_CSV_ROWS) {
    return { rows: [], fatal: `Too many rows (max ${MAX_CSV_ROWS} per import).`, headerDetected: !!header };
  }
  if (!header && table[0].length < 3) {
    return {
      rows: [],
      fatal: 'Could not find "Name" and "Price" columns. Use: Category, Name, Price, Description, PrepTime, SpiceLevel.',
      headerDetected: false,
    };
  }

  const get = (cells: string[], f: Field) => {
    const idx = columns[f];
    return idx === undefined ? '' : (cells[idx] ?? '').trim();
  };

  const seen = new Set<string>();
  const rows: ParsedMenuRow[] = dataRows.map((cells, i) => {
    const errors: string[] = [];
    const name = get(cells, 'name');
    const category = get(cells, 'category') || 'Uncategorized';
    const rawPrice = get(cells, 'price');
    const price = Number(rawPrice.replace(/[^\d.]/g, ''));

    if (!name) errors.push('Name is required');
    else if (name.length > 80) errors.push('Name is longer than 80 characters');
    if (!rawPrice) errors.push('Price is required');
    else if (!Number.isFinite(price) || price <= 0) errors.push('Price must be a positive number');
    else if (price > 10000000) errors.push('Price is unrealistically large');

    if (name) {
      const key = `${name.toLowerCase()}|${category.toLowerCase()}`;
      if (seen.has(key)) errors.push('Duplicate of an earlier row in this file');
      seen.add(key);
    }

    return {
      line: firstLine + i,
      category: category.slice(0, 60),
      name,
      price: Number.isFinite(price) ? price : 0,
      description: get(cells, 'description').slice(0, 300),
      prepTime: normalizePrepTime(get(cells, 'preptime')),
      spice: get(cells, 'spice').slice(0, 30) || 'Medium',
      errors,
    };
  });

  return { rows, headerDetected: !!header };
}

export function downloadTextFile(filename: string, content: string, mime = 'text/csv;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
