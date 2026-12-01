import Header from "./Header.jsx";
import NavigationButton from "./NavigationButton.jsx";
import radioSelected from "../assets/radio-selected.svg";
import radioUnselected from "../assets/radio-unselected.svg";

const racePredictions = [
  { name: "East Asian", confidence: "96.00%", selected: true },
  { name: "White", confidence: "6.00%" },
  { name: "Black", confidence: "3.00%" },
  { name: "South Asian", confidence: "2.00%" },
  { name: "Latino Hispanic", confidence: "0.00%" },
  { name: "South East Asian", confidence: "0.00%" },
  { name: "Middle Eastern", confidence: "0.00%" },
];

const categories = [
  { value: "EAST ASIAN", label: "RACE", selected: true },
  { value: "20-29", label: "AGE" },
  { value: "FEMALE", label: "SEX" },
];

export default function Demographics({ onBack }) {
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
          {categories.map(({ value, label, selected }) => (
            <button
              key={label}
              type="button"
              aria-pressed={selected}
              className={`flex h-26 min-w-0 flex-col justify-between border-0 border-t border-solid border-t-[#1A1B1C]/30 px-2 py-3 text-left text-xs font-semibold leading-5 tracking-[-0.02em] uppercase sm:px-4 sm:text-base sm:leading-6 ${
                selected
                  ? "bg-[#1A1B1C] text-[#FCFCFC]"
                  : "bg-[#F3F3F4] text-[#1A1B1C] hover:bg-[#E1E1E2]"
              }`}
            >
              <span>{value}</span>
              <span>{label}</span>
            </button>
          ))}
        </aside>

        <section
          aria-label="Race prediction"
          className="relative min-h-100 border-t border-[#1A1B1C] bg-[#F3F3F4] lg:min-h-[clamp(480px,calc(100dvh-416px),544px)]"
        >
          <p className="absolute left-3.75 top-5 text-[40px] font-normal leading-10 tracking-tighter">
            East asian
          </p>

          <div
            role="img"
            aria-label="Confidence 96.00 percent"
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
                strokeDasharray="1146.05 1193.8"
                transform="rotate(-90 192 192)"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-[40px] font-normal leading-10 tracking-tighter">
                96.00
              </span>
              <span className="relative -top-3 text-2xl font-normal leading-6 tracking-tighter">
                %
              </span>
            </div>
          </div>
        </section>

        <section
          aria-label="Race confidence"
          className="min-h-108 border-t border-[#1A1B1C] bg-[#F3F3F4] lg:min-h-[clamp(480px,calc(100dvh-416px),544px)]"
        >
          <div className="flex h-12 items-center justify-between px-4 text-base font-medium leading-6 tracking-[-0.02em] text-[#1A1B1C]/80 uppercase">
            <span>Race</span>
            <span>A.I. Confidence</span>
          </div>
          <ul>
            {racePredictions.map(({ name, confidence, selected }) => (
              <li
                key={name}
                className={`flex h-12 items-center justify-between gap-2 px-4 text-base font-normal leading-6 tracking-[-0.02em] ${
                  selected ? "bg-[#1A1B1C] text-[#FCFCFC]" : "text-[#1A1B1C]"
                }`}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <img
                    src={selected ? radioSelected : radioUnselected}
                    alt=""
                    aria-hidden="true"
                    className="h-3 w-3 shrink-0"
                  />
                  <span className="truncate">{name}</span>
                </span>
                <span className="shrink-0">{confidence}</span>
              </li>
            ))}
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
            className="h-8.75 w-18.25 border border-[#1A1B1C] bg-transparent px-4 py-2.25 text-sm font-semibold leading-4 tracking-[-0.02em] text-[#1A1B1C] uppercase"
          >
            Reset
          </button>
          <button
            type="button"
            className="h-8.75 w-23.75 border border-[#1A1B1C] bg-[#1A1B1C] px-4 py-2.25 text-sm font-semibold leading-4 tracking-[-0.02em] text-[#FCFCFC] uppercase"
          >
            Confirm
          </button>
        </div>
      </footer>
    </div>
  );
}
