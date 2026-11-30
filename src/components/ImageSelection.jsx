import { useRef, useState } from "react";
import Header from "./Header.jsx";
import NavigationButton from "./NavigationButton.jsx";
import PreparingAnalysis from "./PreparingAnalysis.jsx";
import camera from "../assets/camera.svg";
import cameraConnector from "../assets/camera-connector.svg";
import gallery from "../assets/gallery.svg";
import galleryConnector from "../assets/gallery-connector.svg";

const PHASE_TWO_API_URL =
  "https://us-central1-api-skinstric-ai.cloudfunctions.net/skinstricPhaseTwo";

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("The selected image could not be read."));
      }
    };
    reader.onerror = () => reject(new Error("The selected image could not be read."));
    reader.onabort = () => reject(new Error("Reading the selected image was interrupted."));
    reader.readAsDataURL(file);
  });
}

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

function hasExpectedAnalysisData(responseData) {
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

function Rhombuses({ className = "" }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute ${className}`}>
      <div className="absolute left-1/2 top-1/2 h-[340.83px] w-[340.83px] -translate-x-1/2 -translate-y-1/2">
        <div className="h-full w-full animate-diamond-outer motion-reduce:animate-none">
          <div className="h-full w-full rotate-45 border-2 border-dotted border-[#A0A4AB] opacity-30" />
        </div>
      </div>
      <div className="absolute left-1/2 top-1/2 h-[314.20px] w-[314.20px] -translate-x-1/2 -translate-y-1/2">
        <div className="h-full w-full animate-diamond-middle motion-reduce:animate-none">
          <div className="h-full w-full rotate-45 border-2 border-dotted border-[#A0A4AB] opacity-60" />
        </div>
      </div>
      <div className="absolute left-1/2 top-1/2 h-[286.51px] w-[286.51px] -translate-x-1/2 -translate-y-1/2">
        <div className="h-full w-full animate-diamond-inner motion-reduce:animate-none">
          <div className="h-full w-full rotate-45 border-2 border-dotted border-[#A0A4AB]" />
        </div>
      </div>
    </div>
  );
}

export default function ImageSelection({ onBack, onAnalysisComplete }) {
  const fileInputRef = useRef(null);
  const submissionInProgressRef = useRef(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleGalleryClick = () => {
    if (submissionInProgressRef.current) {
      return;
    }

    fileInputRef.current?.click();
  };

  const handleFileChange = async (event) => {
    const [file] = event.target.files ?? [];
    event.target.value = "";

    if (!file || submissionInProgressRef.current) {
      return;
    }

    if (!file.type.startsWith("image/") || file.size === 0) {
      setErrorMessage("Please select a valid image file.");
      return;
    }

    setErrorMessage("");
    submissionInProgressRef.current = true;
    setIsLoading(true);

    let validatedAnalysisData;

    try {
      let dataUrl;
      try {
        dataUrl = await readFileAsDataUrl(file);
      } catch {
        setErrorMessage("We couldn't read this image. Please choose another image.");
        return;
      }

      const dataUrlSeparator = dataUrl.indexOf(",");
      if (dataUrlSeparator === -1) {
        setErrorMessage("We couldn't read this image. Please choose another image.");
        return;
      }

      const imagePayload = {
        image: dataUrl.slice(dataUrlSeparator + 1),
      };

      let response;
      try {
        response = await fetch(PHASE_TWO_API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(imagePayload),
        });
      } catch {
        setErrorMessage(
          "We couldn't connect to the analysis service. Check your connection and try again.",
        );
        return;
      }

      if (!response.ok) {
        setErrorMessage("The image analysis request failed. Please try again.");
        return;
      }

      let responseData;
      try {
        responseData = await response.json();
      } catch {
        setErrorMessage("The analysis service returned an unreadable response. Please try again.");
        return;
      }

      if (!hasExpectedAnalysisData(responseData)) {
        setErrorMessage("The analysis service returned unexpected data. Please try again.");
        return;
      }

      console.log("Phase 2 response:", responseData);
      validatedAnalysisData = responseData;
    } finally {
      submissionInProgressRef.current = false;
      setIsLoading(false);
    }

    onAnalysisComplete?.(validatedAnalysisData);
  };

  if (isLoading) {
    return <PreparingAnalysis />;
  }

  return (
    <div className="relative min-h-screen overflow-y-auto bg-[#FCFCFC] lg:overflow-hidden">
      <Header showEnterCode={false} />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple={false}
        onChange={handleFileChange}
        disabled={isLoading}
        className="hidden"
        tabIndex={-1}
        aria-hidden="true"
      />
      {errorMessage && (
        <p
          role="alert"
          className="fixed bottom-24 left-1/2 z-30 w-[min(90%,32rem)] -translate-x-1/2 rounded border border-red-700 bg-[#FCFCFC] px-4 py-3 text-center text-sm text-red-700 shadow-sm"
        >
          {errorMessage}
        </p>
      )}

      <p className="absolute left-8 top-21.5 z-10 text-[16px] font-semibold leading-6 tracking-[-0.02em] text-[#1A1B1C]">
        TO START ANALYSIS
      </p>

      <main className="absolute inset-x-0 top-1/2 hidden h-120.5 -translate-y-1/2 lg:block">
        <button
          type="button"
          aria-label="Use camera"
          className="absolute left-[calc(25%-241px)] top-0 h-120.5 w-130 origin-[241px_241px] scale-[0.75] bg-transparent text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#1A1B1C] xl:scale-[0.85] 2xl:scale-100"
        >
          <Rhombuses className="left-[70.585px] top-[70.585px] h-[340.83px] w-[340.83px]" />
          <img
            src={camera}
            alt=""
            aria-hidden="true"
            className="absolute left-43.25 top-43.25 h-34 w-34"
          />
          <div className="absolute left-70.25 top-31.5 h-19 w-59.75">
            <img
              src={cameraConnector}
              alt=""
              aria-hidden="true"
              className="absolute left-0 top-4.25 h-14.75 w-16.5"
            />
            <p className="absolute left-18 top-0 h-12 w-41.75 text-left text-[14px] font-normal leading-6 tracking-normal text-[#1A1B1C] uppercase">
              <span className="block">ALLOW A.I.</span>
              <span className="block">TO SCAN YOUR FACE</span>
            </p>
          </div>
        </button>

        <button
          type="button"
          aria-label="Use gallery"
          disabled={isLoading}
          onClick={handleGalleryClick}
          className="absolute left-[calc(75%-247px)] top-0 h-120.5 w-122 origin-[247px_241px] scale-[0.75] bg-transparent text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#1A1B1C] xl:scale-[0.85] 2xl:scale-100"
        >
          <Rhombuses className="left-[76.585px] top-[70.585px] h-[340.83px] w-[340.83px]" />
          <img
            src={gallery}
            alt=""
            aria-hidden="true"
            className="absolute left-44.75 top-43.25 h-34 w-34"
          />
          <div className="absolute left-0 top-70.25 h-23.25 w-52.5">
            <img
              src={galleryConnector}
              alt=""
              aria-hidden="true"
              className="absolute left-[143.67px] top-0 h-[59.37px] w-[66.33px]"
            />
            <p className="absolute left-0 top-11.25 h-12 w-34 text-right text-[14px] font-normal leading-6 tracking-normal text-[#1A1B1C] uppercase">
              <span className="block">ALLOW A.I.</span>
              <span className="block">ACCESS GALLERY</span>
            </p>
          </div>
        </button>
      </main>

      <main className="mx-auto flex w-full flex-col items-center gap-28 px-8 pb-32 pt-24 lg:hidden">
        <button
          type="button"
          aria-label="Use camera"
          className="relative flex h-55 w-55 shrink-0 items-center justify-center bg-transparent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1A1B1C]"
        >
          <Rhombuses className="left-1/2 top-1/2 h-55 w-55 -translate-x-1/2 -translate-y-1/2 *:scale-[0.646]" />
          <img src={camera} alt="" aria-hidden="true" className="relative z-10 h-24 w-24" />
          <p className="absolute -bottom-12 left-1/2 w-64 -translate-x-1/2 text-center text-[14px] font-normal leading-6 tracking-normal text-[#1A1B1C] uppercase">
            ALLOW A.I. TO SCAN YOUR FACE
          </p>
        </button>

        <button
          type="button"
          aria-label="Use gallery"
          disabled={isLoading}
          onClick={handleGalleryClick}
          className="relative flex h-55 w-55 shrink-0 items-center justify-center bg-transparent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1A1B1C]"
        >
          <Rhombuses className="left-1/2 top-1/2 h-55 w-55 -translate-x-1/2 -translate-y-1/2 *:scale-[0.646]" />
          <img src={gallery} alt="" aria-hidden="true" className="relative z-10 h-24 w-24" />
          <p className="absolute -bottom-12 left-1/2 w-64 -translate-x-1/2 text-center text-[14px] font-normal leading-6 tracking-normal text-[#1A1B1C] uppercase">
            ALLOW A.I. ACCESS GALLERY
          </p>
        </button>
      </main>

      <div className="relative z-20 mb-9 ml-8 lg:absolute lg:bottom-9 lg:left-8 lg:m-0">
        <NavigationButton label="Back" direction="left" onClick={onBack} />
      </div>
    </div>
  );
}
