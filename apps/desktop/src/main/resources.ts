import { join } from 'node:path';

const RESOURCES_DIR = join(import.meta.dirname, '../../resources');

/** An image that ships with Offtab. */
export const resourcePath = (file: string): string => join(RESOURCES_DIR, file);
