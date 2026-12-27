import { describeIssue, formatIssue } from './describe-problems.ts';
import { manifestSchema, type Manifest } from './manifest-schema.ts';

export type ManifestResult =
  | { readonly ok: true; readonly manifest: Manifest }
  | { readonly ok: false; readonly problems: readonly string[] };

const parseJson = (text: string): { value: unknown } | { problem: string } => {
  try {
    return { value: JSON.parse(text) };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return { problem: `app.json: isn't valid JSON (${reason})` };
  }
};

/** Reads the text of an `app.json`. Each problem names the field and says what it needs. */
export const parseManifest = (text: string): ManifestResult => {
  const json = parseJson(text);
  if ('problem' in json) return { ok: false, problems: [json.problem] };

  const result = manifestSchema.safeParse(json.value, { error: describeIssue });
  if (!result.success) {
    const problems = result.error.issues.map((issue) => formatIssue(issue, 'app.json'));
    return { ok: false, problems };
  }
  return { ok: true, manifest: result.data };
};
