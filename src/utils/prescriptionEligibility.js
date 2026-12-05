export function hasValidForecastScores(raw) {
  const predicted = raw?.forecast?.predictedScore ?? raw?.predictedScore;
  const target = raw?.balanceSheet?.targetScore ?? raw?.targetScore;
  const valid = (value) => (typeof value === 'number' || typeof value === 'string' && value.trim() !== '') && Number.isFinite(Number(value));
  return valid(predicted) && valid(target) && Number(predicted) >= 0 && Number(predicted) <= 1200 && Number(target) > 0 && Number(target) <= 1200;
}

export function canShowPrescription(roadmap, forecast, studentId) {
  if (forecast?._source !== 'backend' || forecast?._hasValidScores !== true) return false;
  if (studentId && (!forecast.studentId || String(forecast.studentId).toLowerCase() !== String(studentId).toLowerCase())) {
    return false;
  }
  if (roadmap?.studentId && studentId && String(roadmap.studentId).toLowerCase() !== String(studentId).toLowerCase()) {
    return false;
  }
  return (
    hasValidForecastScores(forecast) &&
    Number(forecast.forecast.predictedScore) > 0 &&
    Number(forecast.forecast.predictedScore) < Number(forecast.balanceSheet.targetScore)
  );
}
