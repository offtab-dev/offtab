/** How much Offtab hides from apps' programs. */
export const SANDBOX_LEVELS = ['auto', 'strict', 'off'] as const;
export type SandboxLevel = (typeof SANDBOX_LEVELS)[number];

export const DEFAULT_SANDBOX_LEVEL: SandboxLevel = 'auto';
