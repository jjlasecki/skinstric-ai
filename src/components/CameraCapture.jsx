import { useCallback, useEffect, useRef, useState } from "react";
import camera from "../assets/camera.svg";
import captureButton from "../assets/capture-button.svg";
import Header from "./Header.jsx";
import NavigationButton from "./NavigationButton.jsx";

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
          (instruction) => (
            <li
              key={instruction}
              className="flex items-center gap-1.25 text-sm font-normal leading-6 tracking-normal uppercase"
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 shrink-0 rotate-45 border bg-transparent ${diamondColor}`}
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
          className="mt-6 border border-[#1A1B1C] px-4 py-2 text-sm font-semibold tracking-[-0.02em] uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A1B1C]"
        >
          Return to image selection
        </button>
      </section>
    </div>
  );
}

export default function CameraCapture({ onBack }) {
  const [cameraState, setCameraState] = useState("initializing");
  const [cameraError, setCameraError] = useState("");
  const [cameraStream, setCameraStream] = useState(null);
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
  }, []);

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

      {cameraState === "initializing" && <InitializationScreen />}

      {cameraState === "error" && (
        <CameraError message={cameraError} onBack={onBack} />
      )}

      {cameraState === "live" && (
        <>
          <Header location="ANALYSIS" showEnterCode={false} variant="light" />

          <button
            type="button"
            aria-label="Take picture"
            className="absolute top-20 right-4 z-20 flex h-[62px] -translate-y-0 items-center gap-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FCFCFC] md:top-1/2 md:right-8 md:-translate-y-1/2"
          >
            <span className="text-[14px] font-semibold leading-4 tracking-[-0.02em] text-[#FCFCFC]/70 uppercase">
              TAKE PICTURE
            </span>
            <img src={captureButton} alt="" aria-hidden="true" className="h-[62px] w-[62px]" />
          </button>

          <div className="absolute top-20 left-4 z-20 md:top-auto md:bottom-9 md:left-8">
            <NavigationButton
              label="BACK"
              direction="left"
              onClick={onBack}
              variant="light"
            />
          </div>

          <SelfieInstructions
            light
            className="absolute bottom-4 left-1/2 w-[min(492px,calc(100vw-32px))] -translate-x-1/2 md:bottom-12"
          />
        </>
      )}
    </main>
  );
}
