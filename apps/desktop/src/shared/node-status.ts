import { z } from 'zod';

/** How Offtab chooses the Node for apps' backends and setup commands. */
export const NODE_CHOICES = ['automatic', 'built-in', 'file'] as const;
export type NodeChoice = (typeof NODE_CHOICES)[number];

export const DEFAULT_NODE_CHOICE: NodeChoice = 'automatic';

/** The first one that runs TypeScript files, as Offtab's own loader is one. */
export const OLDEST_NODE = '22.18';

export const nodeStatusSchema = z.object({
  choice: z.enum(NODE_CHOICES),
  /** The one that's used, which isn't the chosen file if that has gone. */
  node: z.object({
    path: z.string(),
    /** Such as `24.14.0`. */
    version: z.string(),
    source: z.enum(['nvm', 'computer', 'built-in']),
  }),
  /** The version of a Node on the computer that Offtab can't use, when it found no better one. */
  unusableVersion: z.string().nullable(),
  isFileUnusable: z.boolean(),
});

export type NodeStatus = z.infer<typeof nodeStatusSchema>;
/** The Node that runs apps' backends and setup commands. */
export type AppNode = NodeStatus['node'];
