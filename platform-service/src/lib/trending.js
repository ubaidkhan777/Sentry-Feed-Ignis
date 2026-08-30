/**
 * Engagement-aware trending score, in the spirit of Hacker News' ranking
 * but folding in comment velocity and the ML toxicity score so that
 * borderline-flagged content can't ride raw upvotes to the top of the feed
 * (see proposal 3.5 / 6.1 "sentiment- and engagement-aware trending").
 *
 * score = (upvotes - downvotes + commentWeight * comments) / (ageHours + 2)^gravity
 *         * toxicityPenalty
 */
const GRAVITY = 1.5;
const COMMENT_WEIGHT = 0.5;

function computeScore({ upvotes, downvotes, commentCount, createdAt, toxicityScore = 0 }) {
  const ageHours = (Date.now() - new Date(createdAt).getTime()) / 36e5;
  const netVotes = upvotes - downvotes;
  const rawScore = netVotes + COMMENT_WEIGHT * commentCount;

  // Penalize content the classifier is uncertain/concerned about, without
  // hiding it outright — full removal is a human moderator decision.
  const toxicityPenalty = 1 - Math.min(toxicityScore, 0.8) * 0.5;

  const score = (rawScore * toxicityPenalty) / Math.pow(ageHours + 2, GRAVITY);
  return score;
}

module.exports = { computeScore };
