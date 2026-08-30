/**
 * Wraps an async Express route handler so rejected promises are passed to
 * next(err) instead of becoming an unhandled rejection.
 *
 * Express 4 does NOT catch errors thrown inside `async (req, res) => {}`
 * handlers automatically — an unhandled rejection from a bad Prisma query,
 * a network blip to the ML service, etc. will crash the whole Node
 * process (and take down every other in-flight request with it) unless
 * every route is wrapped like this.
 */
function asyncHandler(fn) {
  return function wrapped(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;
