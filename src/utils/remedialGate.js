export function passedRemedial(result) {
  return result?.isRemedialPassed === true &&
    Number(result.totalQuestions) === 3 && Number(result.score) === 3;
}
