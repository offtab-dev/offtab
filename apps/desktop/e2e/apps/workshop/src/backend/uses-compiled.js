import { greet } from 'compiled-greeting';
import { nameOfSystem } from 'old-clicks/system';

process.stdout.write(`${greet()} on ${nameOfSystem()}`);
