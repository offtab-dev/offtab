import { getOfftabInfo } from 'offtab';

/** For a setup hook: fails if it can't call Offtab. */
const { name } = await getOfftabInfo();
process.stdout.write(`called ${name}\n`);
