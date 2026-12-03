import Header from "./Header.jsx";
import NavigationButton from "./NavigationButton.jsx";

export default function AnalysisSelection({ onBack, onDemographics }) {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-hidden bg-[#FCFCFC] text-[#1A1B1C]">
      <Header location="ANALYSIS" showEnterCode={false} />

      <section className="absolute left-8 right-8 top-21.5 z-20 lg:right-auto lg:w-84">
        <h1 className="text-base font-semibold leading-6 tracking-[-0.02em]">
          A. I. ANALYSIS
        </h1>
        <p className="mt-2 text-sm font-normal leading-6 tracking-normal">
          <span className="block">A. I. HAS ESTIMATED THE FOLLOWING.</span>
          <span className="block">FIX ESTIMATED INFORMATION IF NEEDED.</span>
        </p>
      </section>

      <main className="relative flex flex-1 items-center justify-center pt-32 pb-24 lg:absolute lg:inset-0 lg:flex-none lg:p-0">
        <div className="relative aspect-square w-[clamp(416px,58vw,762px)] max-w-[130vw]">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute left-1/2 top-1/2 aspect-square w-[55.863292%] -translate-x-1/2 -translate-y-1/2 rotate-45 border-2 border-dotted border-[#A0A4AB]" />
            <div className="absolute left-1/2 top-1/2 aspect-square w-[63.286985%] -translate-x-1/2 -translate-y-1/2 rotate-45 border-2 border-dotted border-[#A0A4AB] opacity-60" />
            <div className="absolute left-1/2 top-1/2 aspect-square w-[70.710678%] -translate-x-1/2 -translate-y-1/2 rotate-45 border-2 border-dotted border-[#A0A4AB] opacity-30" />
          </div>

          <div className="absolute left-1/2 top-1/2 grid aspect-square w-[41.164%] -translate-x-1/2 -translate-y-1/2 rotate-45 grid-cols-2 gap-[1.884%]">
            <button
              type="button"
              onClick={onDemographics}
              className="@container flex aspect-square cursor-pointer items-center justify-center border-0 bg-[#E1E1E2] p-0 text-[#1A1B1C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A1B1C]"
            >
              <span className="block w-full -rotate-45 whitespace-nowrap text-center text-[clamp(8px,12cqw,16px)] font-semibold leading-6 tracking-[-0.02em] uppercase">
                DEMOGRAPHICS
              </span>
            </button>
            <div className="@container flex aspect-square items-center justify-center bg-[#F3F3F4] text-[#1A1B1C]">
              <span className="block w-full -rotate-45 wrap-break-word text-center text-[clamp(8px,12cqw,16px)] font-semibold leading-6 tracking-[-0.02em] uppercase">
                <span className="block">COSMETIC</span>
                <span className="block">CONCERNS</span>
              </span>
            </div>
            <div className="@container flex aspect-square items-center justify-center bg-[#F3F3F4] text-[#1A1B1C]">
              <span className="block w-full -rotate-45 wrap-break-word text-center text-[clamp(8px,12cqw,16px)] font-semibold leading-6 tracking-[-0.02em] uppercase">
                <span className="block">SKIN TYPE</span>
                <span className="block">DETAILS</span>
              </span>
            </div>
            <div className="@container flex aspect-square items-center justify-center bg-[#F3F3F4] text-[#1A1B1C]">
              <span className="block w-full -rotate-45 wrap-break-word text-center text-[clamp(8px,12cqw,16px)] font-semibold leading-6 tracking-[-0.02em] uppercase">
                WEATHER
              </span>
            </div>
          </div>
        </div>
      </main>

      <nav
        aria-label="Analysis navigation"
        className="absolute bottom-9 left-2 right-2 z-20 flex items-center justify-between sm:left-8 sm:right-8"
      >
        <NavigationButton label="Back" direction="left" onClick={onBack} />
        <NavigationButton label="Get Summary" direction="right" />
      </nav>
    </div>
  );
}
