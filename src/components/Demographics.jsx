import { useEffect, useState } from "react";
import Header from "./Header.jsx";
import NavigationButton from "./NavigationButton.jsx";
import radioSelected from "../assets/radio-selected.svg";
import radioUnselected from "../assets/radio-unselected.svg";

const confidenceCircleCircumference = 2 * Math.PI * 190;
const selectedAttributesStorageKey = "skinstric-ai-demographic-selections";

function getSortedPredictions(scores) {
  if (
    scores === null ||
    typeof scores !== "object" ||
    Array.isArray(scores)
  ) {
    return [];
  }

  return Object.entries(scores)
    .filter(([name, score]) => name.trim().length > 0 && Number.isFinite(score))
    .map(([name, score]) => ({ name, score }))
    .sort((first, second) => second.score - first.score);
}

function formatPercentage(score) {
  return `${(score * 100).toFixed(2)}%`;
}

function capitalizeFirstLetter(value) {
  const lowercaseValue = value.toLowerCase();
  return lowercaseValue.charAt(0).toUpperCase() + lowercaseValue.slice(1);
}

function capitalizeWords(value) {
  return value
    .toLowerCase()
    .replace(
      /(^|[^\p{L}\p{M}])(\p{L})/gu,
      (match, separator, letter) => `${separator}${letter.toUpperCase()}`,
    );
}

export default function Demographics({ analysisData, onBack }) {
  const [activeCategory, setActiveCategory] = useState("race");
  const racePredictions = getSortedPredictions(analysisData?.data?.race);
  const agePredictions = getSortedPredictions(analysisData?.data?.age);
  const genderPredictions = getSortedPredictions(analysisData?.data?.gender);
  const [selectedAttributes, setSelectedAttributes] = useState(() => ({
    race: racePredictions[0]?.name ?? null,
    age: agePredictions[0]?.name ?? null,
    sex: genderPredictions[0]?.name ?? null,
  }));

  useEffect(() => {
    try {
      window.localStorage.setItem(
        selectedAttributesStorageKey,
        JSON.stringify(selectedAttributes),
      );
    } catch (error) {
      console.warn("Unable to save demographic selections to localStorage.", error);
    }
  }, [selectedAttributes]);

  const categories = [
    {
      key: "race",
      value: selectedAttributes.race ?? "",
      label: "RACE",
      heading: "Race",
      predictions: racePredictions,
    },
    {
      key: "age",
      value: selectedAttributes.age ?? "",
      label: "AGE",
      heading: "Age",
      predictions: agePredictions,
    },
    {
      key: "sex",
      value: selectedAttributes.sex ?? "",
      label: "SEX",
      heading: "Sex",
      predictions: genderPredictions,
    },
  ];
  const activeCategoryData = categories.find(
    (category) => category.key === activeCategory,
  );
  const activePredictions = activeCategoryData?.predictions ?? [];
  const selectedAttribute = selectedAttributes[activeCategory];
  const selectedPrediction =
    activePredictions.find(({ name }) => name === selectedAttribute) ?? null;

  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-[#FCFCFC] text-[#1A1B1C] lg:flex lg:flex-col lg:pb-9">
      <div className="shrink-0">
        <Header location="ANALYSIS" showEnterCode={false} />
      </div>

      <section className="shrink-0 px-8 pt-5.5">
        <h1 className="text-base font-semibold leading-6 tracking-[-0.02em] uppercase">
          A. I. ANALYSIS
        </h1>
        <h2 className="mt-1.25 text-[clamp(48px,3.75vw,72px)] font-normal leading-16 tracking-[-0.06em] uppercase">
          DEMOGRAPHICS
        </h2>
        <p className="mt-2.75 text-sm font-normal leading-6 tracking-normal uppercase">
          PREDICTED RACE &amp; AGE
        </p>
      </section>

      <main className="mx-4 mt-10 grid grid-cols-1 gap-4 pb-8 sm:mx-8 lg:mt-[clamp(24px,calc(100dvh-870px),90px)] lg:grid-cols-[minmax(0,208fr)_minmax(0,1168fr)_minmax(0,448fr)] lg:pb-0">
        <aside aria-label="Demographic categories" className="grid grid-cols-3 gap-2 lg:grid-cols-1 lg:grid-rows-[repeat(3,104px)] lg:content-start lg:gap-2">
          {categories.map(({ key, value, label }) => {
            const selected = key === activeCategory;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={selected}
                onClick={() => setActiveCategory(key)}
                className={`flex h-26 min-w-0 cursor-pointer flex-col justify-between border-0 border-t border-solid border-t-[#1A1B1C]/30 px-2 py-3 text-left text-xs font-semibold leading-5 tracking-[-0.02em] uppercase sm:px-4 sm:text-base sm:leading-6 ${
                  selected
                    ? "bg-[#1A1B1C] text-[#FCFCFC]"
                    : "bg-[#F3F3F4] text-[#1A1B1C] hover:bg-[#E1E1E2]"
                }`}
              >
                <span>{value}</span>
                <span>{label}</span>
              </button>
            );
          })}
        </aside>

        <section
          aria-label={`${activeCategoryData?.heading ?? "Race"} prediction`}
          className="relative min-h-100 border-t border-[#1A1B1C] bg-[#F3F3F4] lg:min-h-[clamp(480px,calc(100dvh-416px),544px)]"
        >
          {selectedPrediction ? (
            <>
              <p className="absolute left-3.75 top-5 text-[40px] font-normal leading-10 tracking-tighter">
                {capitalizeFirstLetter(selectedPrediction.name)}
              </p>

              <div
                role="img"
                aria-label={`Confidence ${formatPercentage(selectedPrediction.score)}`}
                className="absolute right-4 bottom-6 aspect-square w-[min(384px,65%)]"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 384 384"
                  className="h-full w-full"
                >
                  <circle
                    cx="192"
                    cy="192"
                    r="190"
                    fill="none"
                    stroke="#C1C2C3"
                    strokeWidth="3"
                  />
                  <circle
                    cx="192"
                    cy="192"
                    r="190"
                    fill="none"
                    stroke="#1A1B1C"
                    strokeWidth="3"
                    strokeDasharray={`${confidenceCircleCircumference * selectedPrediction.score} ${confidenceCircleCircumference}`}
                    transform="rotate(-90 192 192)"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-[40px] font-normal leading-10 tracking-tighter">
                    {(selectedPrediction.score * 100).toFixed(2)}
                  </span>
                  <span className="relative -top-3 text-2xl font-normal leading-6 tracking-tighter">
                    %
                  </span>
                </div>
              </div>
            </>
          ) : (
            <p className="absolute left-3.75 top-5 text-base font-normal leading-6">
              No prediction data available.
            </p>
          )}
        </section>

        <section
          aria-label={`${activeCategoryData?.heading ?? "Race"} confidence`}
          className="min-h-108 border-t border-[#1A1B1C] bg-[#F3F3F4] lg:min-h-[clamp(480px,calc(100dvh-416px),544px)]"
        >
          <div className="flex h-12 items-center justify-between px-4 text-base font-medium leading-6 tracking-[-0.02em] text-[#1A1B1C]/80 uppercase">
            <span>{activeCategoryData?.heading ?? "Race"}</span>
            <span>A.I. Confidence</span>
          </div>
          <ul>
            {activePredictions.length > 0 ? (
              activePredictions.map(({ name, score }) => {
                const selected = name === selectedAttribute;
                return (
                  <li key={name}>
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        setSelectedAttributes((current) => ({
                          ...current,
                          [activeCategory]: name,
                        }))
                      }
                      className={`flex h-12 w-full cursor-pointer items-center justify-between gap-2 px-4 text-left text-base font-normal leading-6 tracking-[-0.02em] ${
                        selected
                          ? "bg-[#1A1B1C] text-[#FCFCFC]"
                          : "text-[#1A1B1C]"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <img
                          src={selected ? radioSelected : radioUnselected}
                          alt=""
                          aria-hidden="true"
                          className="h-3 w-3 shrink-0"
                        />
                        <span className="truncate">{capitalizeWords(name)}</span>
                      </span>
                      <span className="shrink-0">{formatPercentage(score)}</span>
                    </button>
                  </li>
                );
              })
            ) : (
              <li className="px-4 py-3 text-base font-normal leading-6 tracking-[-0.02em]">
                No prediction data available.
              </li>
            )}
          </ul>
        </section>
      </main>

      <footer className="flex flex-col items-center gap-6 px-4 pb-8 sm:px-8 lg:relative lg:mt-8 lg:flex-row lg:shrink-0 lg:justify-between lg:gap-0 lg:px-8 lg:pb-0">
        <NavigationButton label="Back" direction="left" onClick={onBack} />
        <p className="text-center text-base font-normal leading-6 tracking-[-0.02em] text-[#A0A4AB] lg:absolute lg:left-1/2 lg:-translate-x-1/2">
          If A.I. estimate is wrong, select the correct one.
        </p>
        <div className="flex items-center gap-4.25">
          <button
            type="button"
            className="h-8.75 w-18.25 cursor-pointer border border-[#1A1B1C] bg-transparent px-4 py-2.25 text-sm font-semibold leading-4 tracking-[-0.02em] text-[#1A1B1C] uppercase"
          >
            Reset
          </button>
          <button
            type="button"
            className="h-8.75 w-23.75 cursor-pointer border border-[#1A1B1C] bg-[#1A1B1C] px-4 py-2.25 text-sm font-semibold leading-4 tracking-[-0.02em] text-[#FCFCFC] uppercase"
          >
            Confirm
          </button>
        </div>
      </footer>
    </div>
  );
}
