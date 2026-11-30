export default function PreparingAnalysis() {
  return (
    <main className="grid min-h-dvh w-full place-items-center overflow-hidden bg-[#FCFCFC]">
      <div className="relative grid aspect-square w-[clamp(180px,31.4599vw,604.03px)] max-w-[min(63vw,63vh)] place-items-center">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute left-1/2 top-1/2 aspect-square w-[67.07945%] -translate-x-1/2 -translate-y-1/2 rotate-45 animate-diamond-inner border-2 border-dotted border-[#A0A4AB] motion-reduce:animate-none" />
          <div className="absolute left-1/2 top-1/2 aspect-square w-[82.446236%] -translate-x-1/2 -translate-y-1/2 rotate-45 animate-diamond-middle border-2 border-dotted border-[#A0A4AB] opacity-60 motion-reduce:animate-none" />
          <div className="absolute left-1/2 top-1/2 aspect-square w-full -translate-x-1/2 -translate-y-1/2 rotate-45 animate-diamond-outer border-2 border-dotted border-[#A0A4AB] opacity-30 motion-reduce:animate-none" />
        </div>
        <p
          role="status"
          aria-live="polite"
          className="relative z-10 w-full px-2 text-center text-base font-semibold leading-6 tracking-[-0.02em] text-[#1A1B1C]"
        >
          PREPARING YOUR ANALYSIS ...
        </p>
      </div>
    </main>
  );
}
