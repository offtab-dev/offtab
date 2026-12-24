import * as appSdk from '@offtab/app-sdk';
import * as react from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import * as reactDom from 'react-dom';
import * as reactDomClient from 'react-dom/client';
import { SHARED_MODULES_GLOBAL } from '../../../shared/shared-modules';
import type { SharedModule } from '../../../shared/shared-modules';

const MODULES: Readonly<Record<SharedModule, unknown>> = {
  react,
  'react/jsx-runtime': jsxRuntime,
  'react-dom': reactDom,
  'react-dom/client': reactDomClient,
  '@offtab/app-sdk': appSdk,
};

/** Gives apps Offtab's copies of the shared packages. Call before loading any app. */
export const shareModules = (): void => {
  Object.assign(globalThis, { [SHARED_MODULES_GLOBAL]: MODULES });
};
