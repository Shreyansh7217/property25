/**
 * Backport of React's own fix for hydration of elements whose children are still streaming.
 *
 * The React build inside Next 15.5 (19.2.0-canary-0bdb9206-20250818) resumes a suspended HTML
 * element without moving its hydration pointer back to that element. The element is then compared
 * with its own first child, which raises error #418 and makes React throw away the server-rendered
 * page and render all of it again in the browser. Next 16 ships the corrected code used below.
 *
 * The replacement applies only when the source is exactly the affected code, so it stops doing
 * anything as soon as Next is upgraded. Delete this file and its rule in next.config.ts then.
 */
const AFFECTED = `    case 5:
      resetHooksOnUnwind(next);
    default:
      unwindInterruptedWork(current, next),`;

const CORRECTED = `    case 5:
      resetHooksOnUnwind(next);
      var fiber = next;
      fiber === hydrationParentFiber &&
        (isHydrating
          ? (popToNextHostParent(fiber),
            5 === fiber.tag &&
              null != fiber.stateNode &&
              (nextHydratableInstance = fiber.stateNode))
          : (popToNextHostParent(fiber), (isHydrating = !0)));
    default:
      unwindInterruptedWork(current, next),`;

const REQUIRED = [
  "function popToNextHostParent(fiber)",
  "var hydrationParentFiber = null",
  "nextHydratableInstance = null",
];

function applyFix(source) {
  const parts = source.split(AFFECTED);
  if (parts.length !== 2 || !REQUIRED.every((text) => source.includes(text))) return source;
  return parts.join(CORRECTED);
}

module.exports = function reactHydrationReplayFix(source) {
  return applyFix(source);
};
module.exports.applyFix = applyFix;
