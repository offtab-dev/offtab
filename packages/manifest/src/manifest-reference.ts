import { createJsonSchema } from './json-schema.ts';

/** The parts of JSON Schema that the manifest uses. */
interface FieldSchema {
  readonly type?: string;
  readonly description?: string;
  readonly default?: unknown;
  readonly enum?: readonly string[];
  readonly anyOf?: readonly unknown[];
  readonly items?: FieldSchema;
  readonly properties?: Readonly<Record<string, FieldSchema>>;
  readonly required?: readonly string[];
}

type Row = readonly string[];

const HEADINGS: Row = ['Field', 'Type', 'Default', 'What it does'];
const TYPE_NAMES: Readonly<Record<string, string>> = {
  string: 'text',
  integer: 'whole number',
  boolean: 'true or false',
  array: 'list',
};

const code = (text: string): string => `\`${text}\``;

const typeOf = ({ type = '', enum: values, anyOf, items }: FieldSchema): string => {
  if (values) return values.map((value) => code(`"${value}"`)).join(', ');
  if (anyOf) return 'text or whole number';
  if (items) return items.properties ? 'list of objects' : 'list of text';
  return TYPE_NAMES[type] ?? type;
};

const defaultOf = (field: FieldSchema, isRequired: boolean): string => {
  if (isRequired) return '**required**';
  if (field.default === undefined || field.properties) return '';
  return code(JSON.stringify(field.default));
};

/** Lines the columns up the way Prettier does. */
const tableOf = (rows: readonly Row[]): string => {
  const widths = HEADINGS.map((_, column) =>
    Math.max(...[HEADINGS, ...rows].map((row) => row[column]?.length ?? 0)),
  );
  const line = (cells: Row, filler = ' '): string =>
    `| ${cells.map((cell, column) => cell.padEnd(widths[column] ?? 0, filler)).join(' | ')} |`;
  return [line(HEADINGS), line(['', '', '', ''], '-'), ...rows.map((row) => line(row))].join('\n');
};

/** A table for an object, then one for each object inside it. */
const sectionsOf = (title: string, prefix: string, schema: FieldSchema): readonly string[] => {
  const fields = Object.entries(schema.properties ?? {});
  const rows = fields.map(([name, field]) => [
    code(name),
    typeOf(field),
    defaultOf(field, schema.required?.includes(name) ?? false),
    field.description ?? '',
  ]);
  const nested = fields.flatMap(([name, field]) => {
    const path = `${prefix}${name}${field.items ? '[]' : ''}`;
    const inner = field.items ?? field;
    return inner.properties ? sectionsOf(code(path), `${path}.`, inner) : [];
  });
  return [`## ${title}`, tableOf(rows), ...nested];
};

/** The tables in `docs/app-json.md`. */
export const createManifestReference = (): string =>
  sectionsOf('Top level', '', createJsonSchema() as FieldSchema).join('\n\n');
