/**
 * Unlimited MCQ Practice Cycle & Student Statistics Engine.
 * - Uses all available questions in the selected filter once per cycle.
 * - Never reveals database total counts to public UI.
 * - Records every attempt separately per cycle without overwriting previous results.
 */

export function shuffleQuestionsForCycle(questions = [], rng = Math.random) {
  const arr = [...questions];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function buildCycleQuestionList(questions = [], cycleNumber = 1, rng = Math.random) {
  if (!Array.isArray(questions) || questions.length === 0) return [];
  // Keep Cycle 1 clean/natural or shuffled? Keep Cycle 1 as ordered list (or if cycle > 1, fresh randomized order)
  if (cycleNumber <= 1) return [...questions];
  return shuffleQuestionsForCycle(questions, rng);
}

export function formatAccuracyPercent(correct, attempted) {
  if (!attempted || attempted <= 0) return '0';
  const raw = (correct / attempted) * 100;
  return Number(raw.toFixed(2)).toString();
}

export function computeStudentStats(attemptHistory = [], legacySolvedIds = [], legacyCorrectIds = []) {
  const recordedCount = Array.isArray(attemptHistory) ? attemptHistory.length : 0;
  if (recordedCount === 0 && Array.isArray(legacySolvedIds) && legacySolvedIds.length > 0) {
    const attempted = legacySolvedIds.length;
    const correct = Array.isArray(legacyCorrectIds) ? legacyCorrectIds.length : 0;
    const wrong = Math.max(0, attempted - correct);
    return {
      attempted,
      correct,
      wrong,
      accuracy: formatAccuracyPercent(correct, attempted),
    };
  }

  const attempted = recordedCount;
  const correct = (attemptHistory || []).filter((a) => Boolean(a.isCorrect)).length;
  const wrong = Math.max(0, attempted - correct);
  return {
    attempted,
    correct,
    wrong,
    accuracy: formatAccuracyPercent(correct, attempted),
  };
}

export function computeCycleProgressPercent(answeredInCycleCount, totalInCycle) {
  if (!totalInCycle || totalInCycle <= 0) return 0;
  return Math.min(100, Math.round((answeredInCycleCount / totalInCycle) * 100));
}

export function createPracticeCycleSession(questions = [], cycleNumber = 1, rng = Math.random) {
  const list = buildCycleQuestionList(questions, cycleNumber, rng);
  return {
    cycleNumber,
    questionOrderIds: list.map((q) => q.id),
    cursor: 0,
    completed: false,
    cycleAttempts: [], // [{ questionId, selectedOption, isCorrect, cycle }]
  };
}
