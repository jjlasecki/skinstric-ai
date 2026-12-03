export const PHASE_TWO_API_URL =
  "https://us-central1-api-skinstric-ai.cloudfunctions.net/skinstricPhaseTwo";

function isScoreObject(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.keys(value).length > 0 &&
    Object.values(value).every(
      (score) => typeof score === "number" && Number.isFinite(score),
    )
  );
}

export function hasExpectedAnalysisData(responseData) {
  return (
    responseData !== null &&
    typeof responseData === "object" &&
    !Array.isArray(responseData) &&
    typeof responseData.message === "string" &&
    responseData.data !== null &&
    typeof responseData.data === "object" &&
    !Array.isArray(responseData.data) &&
    isScoreObject(responseData.data.race) &&
    isScoreObject(responseData.data.age) &&
    isScoreObject(responseData.data.gender)
  );
}
