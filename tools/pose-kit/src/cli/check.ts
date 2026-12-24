import { loadTechnique, resolveTechniqueFile } from '../load';
import { countCrossings, countIssues, formatReport, reportTechnique } from '../report';

const USAGE = `Usage: pnpm pose:check <slug|path.json> [--strict] [--steps-only]

Checks one technique of CONTENT_DIR (default content/): schema (blocking), bone lengths against
the standard body (same 12 % rule as the editor), joints under the mat, joints outside the human
range (back, knees turned round, feet, elbows, wrists, head; at the steps and inside transitions), rough overlap between fighters,
body parts sinking into each other (the mannequin's volume; pnpm pose:separate pushes them apart).
Body parts going THROUGH each other (CROSSING, at the steps and inside transitions, shorts included)
are blocking: a grip or a contact is fine, a limb coming out of the other side is not.
The rest of the overlap detection is an APPROXIMATE heuristic on the bare skeleton: treat it as a hint.
--steps-only skips the transitions (steps that do not follow each other, as poses-de-reference).
Exit code 1 on an invalid file, on any crossing, or on any warning with --strict.`;

const args = process.argv.slice(2);
const strict = args.includes('--strict');
const stepsOnly = args.includes('--steps-only');
const target = args.find((a) => !a.startsWith('--'));
if (!target || args.includes('--help')) {
  console.log(USAGE);
  process.exit(target ? 0 : 2);
}

let file: string;
try {
  file = resolveTechniqueFile(target);
} catch (error) {
  console.error((error as Error).message);
  process.exit(2);
}

const loaded = loadTechnique(file);
if (!loaded.ok) {
  console.error(`INVALID  ${loaded.file}`);
  for (const e of loaded.errors) console.error(`  ${e}`);
  process.exit(1);
}

const reports = reportTechnique(loaded.technique, { stepsOnly });
console.log(formatReport(loaded.technique, reports));
const issues = countIssues(reports);
console.log(issues === 0 ? '\nNo warning.' : `\n${issues} warning(s) (not blocking).`);
const crossings = countCrossings(reports);
if (crossings > 0) console.error(`${crossings} CROSSING(S): bodies go through each other, to fix.`);
process.exit(crossings > 0 || (strict && issues > 0) ? 1 : 0);
