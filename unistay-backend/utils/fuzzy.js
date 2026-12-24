const STOP_WORDS = new Set(["of", "the", "for", "and"]);

// Words that mean the same thing, mapped to one form before comparing.
const SYNONYMS = {
  bengaluru: "bangalore",
  bengalooru: "bangalore",
  bengalore: "bangalore",
  banglore: "bangalore",
};

function normalize(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

function words(s) {
  return normalize(s)
    .split(" ")
    .filter((w) => w && !STOP_WORDS.has(w))
    .map((w) => SYNONYMS[w] || w);
}

function levenshtein(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return dp[a.length][b.length];
}

// A query word matches if it is equal, a prefix (3+ letters), or a small typo away (5+ letters).
function wordMatches(qw, targetWords) {
  return targetWords.some((tw) => {
    if (tw === qw) return true;
    if (qw.length >= 3 && tw.startsWith(qw)) return true;
    if (qw.length >= 5) {
      const allowed = qw.length >= 8 ? 2 : 1;
      return levenshtein(qw, tw) <= allowed;
    }
    return false;
  });
}

// 100 = exact name or short name, 80 = every query word matched, lower = partial.
function scoreCampus(query, campus) {
  const qWords = words(query);
  if (qWords.length === 0) return 0;

  const qNorm = normalize(query);
  const names = [campus.name, ...(campus.shortNames || [])];
  if (names.some((n) => normalize(n) === qNorm)) return 100;

  let best = 0;
  for (const n of names) {
    const targetWords = words(n);
    const matched = qWords.filter((w) => wordMatches(w, targetWords)).length;
    best = Math.max(best, (matched / qWords.length) * 80);
  }

  // Also match queries that combine the college name with its area, city, or district
  // (e.g. "Alva's Institute of Technology moodbidri"), when at least one name word matches.
  if (best < 80 && best > 0) {
    const locWords = words([campus.area, campus.city, campus.district, campus.state].filter(Boolean).join(" "));
    if (locWords.length > 0) {
      const nameWords = names.flatMap((n) => words(n));
      const matchedName = qWords.some((w) => wordMatches(w, nameWords));
      if (matchedName) {
        const combined = [...nameWords, ...locWords];
        const matched = qWords.filter((w) => wordMatches(w, combined)).length;
        best = Math.max(best, (matched / qWords.length) * 80);
      }
    }
  }

  return best;
}

module.exports = { normalize, scoreCampus };