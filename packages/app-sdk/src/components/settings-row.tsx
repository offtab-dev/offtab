import type { ReactNode } from 'react';

export interface SettingsRowProps {
  readonly label: string;
  /** A short line under the label. */
  readonly description?: ReactNode;
  /** The `id` of the control, if there's one. Clicking the label then goes to it. */
  readonly htmlFor?: string;
  /** The control, on the right. */
  readonly children?: ReactNode;
}

/** The description's `id`, for the control's `aria-describedby`. */
export const descriptionIdOf = (controlId: string): string => `${controlId}-description`;

/** One setting with a control of your own, such as a `Button`. Goes in a `SettingsCard`. */
export const SettingsRow = ({ label, description, htmlFor, children }: SettingsRowProps) => (
  <div className="flex min-h-13 flex-wrap items-center gap-2.5 border-line px-4 py-2.5 not-first:border-t">
    <div className="min-w-50 flex-1">
      {htmlFor === undefined ? (
        <div className="font-medium">{label}</div>
      ) : (
        <label htmlFor={htmlFor} className="font-medium">
          {label}
        </label>
      )}
      {description !== undefined && (
        <div
          id={htmlFor === undefined ? undefined : descriptionIdOf(htmlFor)}
          className="text-xs wrap-anywhere text-muted"
        >
          {description}
        </div>
      )}
    </div>
    {children}
  </div>
);
