import { useCallback, useEffect, useRef, useState } from "react";
import camera from "../assets/camera.svg";
import captureButton from "../assets/capture-button.svg";
import { hasExpectedAnalysisData, PHASE_TWO_API_URL } from "../analysisApi.js";
import Header from "./Header.jsx";
import NavigationButton from "./NavigationButton.jsx";
import PreparingAnalysis from "./PreparingAnalysis.jsx";

function stopMediaStream(stream) {
  stream?.getTracks().forEach((track) => track.stop());
}

function getCameraErrorMessage(error) {
  if (
    error?.name === "NotAllowedError" ||
    error?.name === "PermissionDeniedError"
  ) {
    return "Camera access was denied. Allow camera access in your browser settings, then return to image selection to try again.";
  }

  if (
    error?.name === "NotFoundError" ||
    error?.name === "DevicesNotFoundError"
  ) {
    return "No camera was found. Connect a camera or choose an image from the gallery.";
  }

  if (
    error?.name === "NotReadableError" ||
    error?.name === "TrackStartError"
  ) {
    return "The camera could not be started. It may already be in use by another application.";
  }

  return "We couldn't start the camera. Check your camera connection and browser permissions, then try again.";
}

function SelfieInstructions({
  light = false,
  initialization = false,
  captured = false,
  className = "",
}) {
  const textColor = light ? "text-[#FCFCFC]" : "text-[#1A1B1C]";
  const diamondColor = light ? "border-[#FCFCFC]" : "border-[#1A1B1C]";
  const widthClass = initialization ? "w-full" : "";
  const paddingClass = initialization ? "px-4" : "";

  return (
    <section
      className={`z-10 flex ${widthClass} flex-col items-center ${paddingClass} text-center ${textColor} ${className}`}
    >
      <h1 className="text-sm font-normal leading-6 tracking-normal uppercase md:whitespace-nowrap">
        TO GET BETTER RESULTS MAKE SURE TO HAVE
      </h1>
      <ul
        className={`mt-4 flex max-w-full flex-wrap justify-center gap-x-8 gap-y-2 md:flex-nowrap ${
          initialization
            ? "md:mt-[clamp(0px,calc(4.2dvh-24px),16px)]"
            : ""
        }`}
      >
        {["NEUTRAL EXPRESSION", "FRONTAL POSE", "ADEQUATE LIGHTING"].map(
          (instruction, index) => (
            <li
              key={instruction}
              className={`flex items-center gap-1.25 text-sm font-normal leading-6 tracking-normal uppercase ${
                captured && index < 2 ? "opacity-50" : ""
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 shrink-0 rotate-45 ${
                  captured
                    ? "border-0 bg-[#FCFCFC]"
                    : `border bg-transparent ${diamondColor}`
                }`}
              />
              {instruction}
            </li>
          ),
        )}
      </ul>
    </section>
  );
}

function InitializationScreen() {
  return (
    <div className="absolute inset-0 flex min-h-dvh flex-col items-center overflow-x-hidden bg-[#FCFCFC] text-[#1A1B1C] md:overflow-hidden">
      <div className="relative mt-[clamp(24px,6vh,64px)] grid aspect-square w-[min(604.03px,70vw,68dvh)] shrink-0 place-items-center md:absolute md:top-1/2 md:left-1/2 md:mt-0 md:w-[min(604.03px,80vw,68dvh)] md:-translate-x-1/2 md:-translate-y-1/2 md:scale-[0.75] xl:scale-[0.85] 2xl:scale-100">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute left-1/2 top-1/2 aspect-square w-[67.07945%] -translate-x-1/2 -translate-y-1/2 rotate-[-15deg] animate-diamond-inner border-2 border-dotted border-[#A0A4AB] motion-reduce:animate-none [@media(min-width:768px)_and_(max-height:800px)]:scale-[0.58]" />
          <div className="absolute left-1/2 top-1/2 aspect-square w-[82.446236%] -translate-x-1/2 -translate-y-1/2 animate-diamond-middle border-2 border-dotted border-[#A0A4AB] opacity-60 motion-reduce:animate-none [@media(min-width:768px)_and_(max-height:800px)]:scale-50" />
          <div className="absolute left-1/2 top-1/2 aspect-square w-full -translate-x-1/2 -translate-y-1/2 rotate-15 animate-diamond-outer border-2 border-dotted border-[#A0A4AB] opacity-30 motion-reduce:animate-none [@media(min-width:768px)_and_(max-width:1279px)_and_(max-height:800px)]:scale-[0.65] [@media(min-width:1280px)_and_(max-width:1535px)_and_(max-height:800px)]:scale-[0.57] [@media(min-width:1536px)_and_(max-height:800px)]:scale-[0.48]" />
        </div>
        <img
          src={camera}
          alt=""
          aria-hidden="true"
          className="relative z-10 w-[34%] md:w-[25.164%]"
        />
        <p
          role="status"
          aria-live="polite"
          className="absolute left-1/2 top-[calc(50%+17%+8px)] z-10 -translate-x-1/2 whitespace-nowrap text-center text-base font-semibold leading-6 tracking-[-0.02em] md:top-[calc(50%+12.582%+10px)]"
        >
          SETTING UP CAMERA ...
        </p>
      </div>

      <SelfieInstructions
        initialization
        className="relative mt-24 mb-8 md:absolute md:top-[75.6%] md:mt-0 md:px-8"
      />
    </div>
  );
}

function CameraError({ message, onBack }) {
  return (
    <div className="absolute inset-0 flex min-h-dvh items-center justify-center bg-[#FCFCFC] px-6 text-[#1A1B1C]">
      <section
        role="alert"
        className="w-full max-w-lg text-center"
        aria-live="assertive"
      >
        <h1 className="text-2xl font-normal leading-8">
          Camera unavailable
        </h1>
        <p className="mt-4 text-base leading-6">{message}</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-6 cursor-pointer border border-[#1A1B1C] px-4 py-2 text-sm font-semibold tracking-[-0.02em] uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A1B1C]"
        >
          Return to image selection
        </button>
      </section>
    </div>
  );
}

export default function CameraCapture({ onBack, onAnalysisComplete }) {
  const [cameraState, setCameraState] = useState("initializing");
  const [cameraError, setCameraError] = useState("");
  const [captureError, setCaptureError] = useState("");
  const [submissionError, setSubmissionError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cameraStream, setCameraStream] = useState(null);
  const [capturedImage, setCapturedImage] = useState("");
  const [cameraRequestKey, setCameraRequestKey] = useState(0);
  const submissionInProgressRef = useRef(false);
  const streamRef = useRef(null);
  const videoRef = useRef(null);

  useEffect(() => {
    let isActive = true;

    const requestCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(
          "Camera access is not supported by this browser. Choose an image from the gallery instead.",
        );
        setCameraState("error");
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "user" } },
          audio: false,
        });

        if (!isActive) {
          stopMediaStream(stream);
          return;
        }

        streamRef.current = stream;
        setCameraStream(stream);
      } catch (error) {
        if (isActive) {
          setCameraError(getCameraErrorMessage(error));
          setCameraState("error");
        }
      }
    };

    void requestCamera();

    return () => {
      isActive = false;
      stopMediaStream(streamRef.current);
      streamRef.current = null;
    };
  }, [cameraRequestKey]);

  const handleCameraFailure = useCallback((error) => {
    setCameraError(getCameraErrorMessage(error));
    setCameraState("error");
    stopMediaStream(streamRef.current);
    streamRef.current = null;
    setCameraStream(null);
  }, []);

  useEffect(() => {
    if (!cameraStream || !videoRef.current) {
      return undefined;
    }

    const video = videoRef.current;
    video.srcObject = cameraStream;
    video.play().catch((error) => {
      if (streamRef.current === cameraStream) {
        handleCameraFailure(error);
      }
    });

    return () => {
      video.pause();
      video.srcObject = null;
    };
  }, [cameraStream, handleCameraFailure]);

  const facingMode =
    cameraStream?.getVideoTracks()[0]?.getSettings?.().facingMode;
  const shouldMirrorPreview = facingMode !== "environment";

  const captureStill = () => {
    const video = videoRef.current;

    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      setCaptureError("The camera image isn't ready yet. Please try again.");
      return;
    }

    try {
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      const context = canvas.getContext("2d");
      if (!context) {
        setCaptureError("We couldn't capture the image. Please try again.");
        return;
      }

      if (shouldMirrorPreview) {
        context.translate(canvas.width, 0);
        context.scale(-1, 1);
      }

      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const imageDataUrl = canvas.toDataURL("image/jpeg", 0.92);
      if (!imageDataUrl.startsWith("data:image/jpeg;base64,")) {
        throw new Error("The captured image could not be encoded.");
      }

      setCapturedImage(imageDataUrl);
      setCaptureError("");
      setCameraState("captured");
      stopMediaStream(streamRef.current);
      streamRef.current = null;
      setCameraStream(null);
    } catch {
      setCaptureError("We couldn't capture the image. Please try again.");
    }
  };

  const returnToLivePreview = () => {
    setCapturedImage("");
    setCaptureError("");
    setCameraError("");
    setSubmissionError("");
    setCameraState("initializing");
    setCameraRequestKey((key) => key + 1);
  };

  const submitCapturedImage = async () => {
    if (submissionInProgressRef.current) {
      return;
    }

    const dataUrlSeparator = capturedImage.indexOf(",");
    if (dataUrlSeparator === -1) {
      setSubmissionError("We couldn't read the captured image. Please take it again.");
      return;
    }

    if (typeof onAnalysisComplete !== "function") {
      setSubmissionError("Analysis could not continue. Please try again.");
      return;
    }

    submissionInProgressRef.current = true;
    setIsSubmitting(true);
    setSubmissionError("");

    try {
      let response;
      try {
        response = await fetch(PHASE_TWO_API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            image: capturedImage.slice(dataUrlSeparator + 1),
          }),
        });
      } catch {
        setSubmissionError(
          "We couldn't connect to the analysis service. Check your connection and try again.",
        );
        return;
      }

      if (!response.ok) {
        setSubmissionError("The image analysis request failed. Please try again.");
        return;
      }

      let responseData;
      try {
        responseData = await response.json();
      } catch {
        setSubmissionError(
          "The analysis service returned an unreadable response. Please try again.",
        );
        return;
      }

      if (!hasExpectedAnalysisData(responseData)) {
        setSubmissionError(
          "The analysis service returned unexpected data. Please try again.",
        );
        return;
      }

      onAnalysisComplete(responseData);
    } finally {
      submissionInProgressRef.current = false;
      setIsSubmitting(false);
    }
  };

  if (isSubmitting) {
    return <PreparingAnalysis />;
  }

  return (
    <main
      className={`relative h-dvh w-full overflow-hidden ${
        cameraState === "live" ? "bg-[#CCCCCC]" : "bg-[#FCFCFC]"
      }`}
    >
      {cameraStream && (
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          aria-label="Live camera preview"
          onCanPlay={(event) => {
            if (event.currentTarget.videoWidth > 0) {
              setCameraState("live");
            }
          }}
          onError={handleCameraFailure}
          className={`absolute inset-0 z-0 h-full w-full object-cover ${
            cameraState === "live" ? "visible" : "invisible"
          } ${shouldMirrorPreview ? "scale-x-[-1]" : ""}`}
        />
      )}

      {cameraState === "captured" && capturedImage && (
        <img
          src={capturedImage}
          alt="Captured selfie preview"
          className="absolute inset-0 z-0 h-full w-full object-cover object-center"
        />
      )}

      {cameraState === "initializing" && <InitializationScreen />}

      {cameraState === "error" && (
        <CameraError message={cameraError} onBack={onBack} />
      )}

      {(cameraState === "live" || cameraState === "captured") && (
        <>
          <Header location="ANALYSIS" showEnterCode={false} variant="light" />

          {cameraState === "live" && (
            <>
              <button
                type="button"
                aria-label="Take picture"
                onClick={captureStill}
                className="absolute top-20 right-4 z-20 flex h-15.5 translate-y-0 cursor-pointer items-center gap-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FCFCFC] md:top-1/2 md:right-8 md:-translate-y-1/2"
              >
                <span className="text-[14px] font-semibold leading-4 tracking-[-0.02em] text-[#FCFCFC]/70 uppercase">
                  TAKE PICTURE
                </span>
                <img
                  src={captureButton}
                  alt=""
                  aria-hidden="true"
                  className="h-15.5 w-15.5"
                />
              </button>

              {captureError && (
                <p
                  role="alert"
                  className="absolute top-36 left-1/2 z-30 w-[min(90%,32rem)] -translate-x-1/2 rounded bg-[#1A1B1C]/75 px-4 py-3 text-center text-sm text-[#FCFCFC] md:top-[calc(50%+48px)]"
                >
                  {captureError}
                </p>
              )}
            </>
          )}

          <div className="absolute top-20 left-4 z-20 md:top-auto md:bottom-9 md:left-8">
            <NavigationButton
              label="BACK"
              direction="left"
              onClick={
                cameraState === "captured" ? returnToLivePreview : onBack
              }
              variant="light"
            />
          </div>

          {cameraState === "captured" && (
            <>
              {submissionError && (
                <p
                  role="alert"
                  className="absolute top-1/2 left-1/2 z-20 w-[min(90%,32rem)] -translate-x-1/2 -translate-y-1/2 rounded bg-[#1A1B1C]/75 px-4 py-3 text-center text-sm text-[#FCFCFC]"
                >
                  {submissionError}
                </p>
              )}
              <p className="absolute top-[clamp(144px,26.46dvh,254px)] left-1/2 z-10 -translate-x-1/2 text-center text-sm font-normal leading-6 tracking-normal text-[#FCFCFC] uppercase">
                GREAT SHOT!
              </p>
              <div className="absolute top-20 right-4 z-20 md:top-auto md:right-8 md:bottom-9">
                <NavigationButton
                  label="PROCEED"
                  direction="right"
                  onClick={submitCapturedImage}
                  variant="light"
                />
              </div>
            </>
          )}

          <SelfieInstructions
            light
            captured={cameraState === "captured"}
            className={`absolute bottom-4 left-1/2 w-[min(492px,calc(100vw-32px))] -translate-x-1/2 ${
              cameraState === "captured" ? "md:bottom-10.5" : "md:bottom-12"
            } md:max-lg:bottom-26`}
          />
        </>
      )}
    </main>
  );
}
