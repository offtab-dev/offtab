/** Starts a comment, or ends a line that carries on, or adds a package's hash. */
const IGNORED = /(?:^|\s)#.*$|\\\s*$|--hash=\S+/g;
/** An option such as `-r other.txt`, a path or URL, or a package file. */
const POINTS_ELSEWHERE = /^[-.]|[/\\]|\.(?:whl|zip|tar|tgz|tar\.\w+)$/i;

/**
 * Whether a `requirements.txt` points to files, folders or URLs. What they hold can change while
 * the text stays the same.
 */
export const pointsElsewhere = (requirements: string): boolean =>
  requirements
    .split(/\r?\n/)
    .map((line) => line.replaceAll(IGNORED, '').trim())
    .some((line) => POINTS_ELSEWHERE.test(line));
