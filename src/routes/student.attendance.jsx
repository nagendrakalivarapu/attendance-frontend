
import * as React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import {
  Camera,
  CameraOff,
  CheckCircle2,
  CircleDot,
  Loader2,
  RefreshCw,
  ScanFace,
  ShieldCheck,
  TriangleAlert,
  VideoOff,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import {
  EmptyState,
  ErrorState,
  InlineAlert,
  Page,
  PageHeader,
  Panel,
} from "@/components/app/primitives";

import {
  api,
  asArray,
  errorMessage,
  messageFrom,
} from "@/lib/api";

import { formatDate, formatTime } from "@/lib/format";
import { pageHead } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/student/attendance")({
  head: () =>
      pageHead(
          "Mark Attendance",
          "Use face recognition to mark attendance for an active class.",
      ),
  component: MarkAttendancePage,
});

// --------------------------------------------------
// CAMERA STATUS UI
// --------------------------------------------------

const STATUS_UI = {
  idle: {
    title: "Camera off",
    tone: "border-border bg-muted text-muted-foreground",
    icon: ScanFace,
  },

  checking: {
    title: "Starting camera",
    tone: "border-slate-blue/25 bg-primary-soft text-primary",
    icon: Loader2,
  },

  ready: {
    title: "Camera ready",
    tone: "border-success/25 bg-success-soft text-success",
    icon: CheckCircle2,
  },

  error: {
    title: "Camera error",
    tone: "border-destructive/25 bg-destructive-soft text-destructive",
    icon: TriangleAlert,
  },
};

// --------------------------------------------------
// WAIT FOR VIDEO READY
// --------------------------------------------------

function waitForVideoReady(video, stream) {
  return new Promise((resolve, reject) => {
    let animationFrame = null;

    const timeout = window.setTimeout(() => {
      if (animationFrame !== null) {
        window.cancelAnimationFrame(animationFrame);
      }

      reject(new Error("Camera video did not become ready."));
    }, 10000);

    const check = () => {
      if (
          video.readyState >= 2 &&
          video.videoWidth > 0 &&
          video.videoHeight > 0
      ) {
        window.clearTimeout(timeout);
        resolve();
        return;
      }

      if (
          !stream.getTracks().some(
              (track) => track.readyState === "live",
          )
      ) {
        window.clearTimeout(timeout);

        reject(
            new Error(
                "Camera stream ended before the video was ready.",
            ),
        );

        return;
      }

      animationFrame = window.requestAnimationFrame(check);
    };

    check();
  });
}

// --------------------------------------------------
// WAIT FOR VIDEO FRAME
// --------------------------------------------------

function waitForVideoFrame(video) {
  return new Promise((resolve) => {
    let settled = false;

    const finish = () => {
      if (settled) return;

      settled = true;
      window.clearTimeout(timeout);
      resolve();
    };

    const timeout = window.setTimeout(finish, 300);

    if (
        typeof video.requestVideoFrameCallback === "function"
    ) {
      video.requestVideoFrameCallback(finish);
    }
  });
}

// --------------------------------------------------
// STUDENT ATTENDANCE PAGE
// --------------------------------------------------

function MarkAttendancePage() {
  const queryClient = useQueryClient();

  const videoRef = React.useRef(null);
  const canvasRef = React.useRef(null);
  const streamRef = React.useRef(null);
  const mountedRef = React.useRef(false);

  const [cameraOn, setCameraOn] = React.useState(false);
  const [cameraLoading, setCameraLoading] = React.useState(false);
  const [cameraError, setCameraError] = React.useState("");

  const [markingId, setMarkingId] = React.useState(null);

  const [error, setError] = React.useState("");
  const [success, setSuccess] = React.useState("");

  const [faceStatus, setFaceStatus] = React.useState("idle");

  const [faceMessage, setFaceMessage] = React.useState(
      "Start the camera to continue.",
  );

  const faceStatusRef = React.useRef("idle");

  faceStatusRef.current = faceStatus;

  // --------------------------------------------------
  // LOAD STUDENT AND ATTENDANCE SESSIONS
  // --------------------------------------------------

  const data = useQuery({
    queryKey: ["student", "attendance"],

    queryFn: async () => {
      const [student, sessions] = await Promise.all([
        api.get("/student/me"),
        api.get("/attendance-sessions/my-open"),
      ]);

      return {
        student,
        sessions: asArray(sessions),
      };
    },
  });

  const student = data.data?.student;
  const sessions = data.data?.sessions ?? [];

  // --------------------------------------------------
  // STOP CAMERA
  // --------------------------------------------------

  const stopCamera = React.useCallback(
      (updateState = true) => {
        streamRef.current
            ?.getTracks()
            .forEach((track) => track.stop());

        streamRef.current = null;

        if (videoRef.current) {
          videoRef.current.pause();
          videoRef.current.srcObject = null;
        }

        if (updateState) {
          setCameraOn(false);
          setFaceStatus("idle");
          setFaceMessage("Start the camera to continue.");
        }
      },
      [],
  );

  // --------------------------------------------------
  // CAMERA CLEANUP
  // --------------------------------------------------

  React.useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      stopCamera(false);
    };
  }, [stopCamera]);

  // --------------------------------------------------
  // CAPTURE CAMERA IMAGE
  // --------------------------------------------------

  const captureImage = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas) {
      throw new Error("Camera is not ready.");
    }

    if (!streamRef.current) {
      throw new Error("Camera is not active.");
    }

    if (
        video.readyState < 2 ||
        video.videoWidth <= 0 ||
        video.videoHeight <= 0
    ) {
      throw new Error(
          "Camera frame is not ready. Please wait a moment.",
      );
    }

    await waitForVideoFrame(video);

    if (!streamRef.current) {
      throw new Error("Camera is not active.");
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext("2d");

    if (!ctx) {
      throw new Error("Unable to access image canvas.");
    }

    ctx.drawImage(
        video,
        0,
        0,
        canvas.width,
        canvas.height,
    );

    return new Promise((resolve, reject) => {
      canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob);
            } else {
              reject(
                  new Error("Failed to capture image."),
              );
            }
          },
          "image/jpeg",
          0.92,
      );
    });
  };

  // --------------------------------------------------
  // START CAMERA
  // --------------------------------------------------

  const startCamera = async () => {
    setCameraError("");
    setError("");
    setSuccess("");

    setCameraLoading(true);
    setFaceStatus("checking");
    setFaceMessage("Starting camera...");

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
            "Camera access is not supported by this browser.",
        );
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });

      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;

      const video = videoRef.current;

      if (!video) {
        throw new Error(
            "Camera video element is not available.",
        );
      }

      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;

      await waitForVideoReady(video, stream);

      await video.play();

      await waitForVideoFrame(video);

      if (!mountedRef.current || !streamRef.current) {
        return;
      }

      // Camera is ready. Actual face recognition happens
      // when the student submits attendance.
      setCameraOn(true);
      setFaceStatus("ready");
      setFaceMessage(
          "Camera ready. You can mark attendance.",
      );

    } catch (err) {
      if (!mountedRef.current) return;

      stopCamera();

      const name = err?.name;

      if (name === "NotAllowedError") {
        setCameraError(
            "Camera permission was denied. Please allow camera access in your browser.",
        );
      } else if (name === "NotFoundError") {
        setCameraError(
            "No camera was found on this device.",
        );
      } else if (name === "NotReadableError") {
        setCameraError(
            "The camera is already being used by another application.",
        );
      } else {
        setCameraError(
            err instanceof Error
                ? err.message
                : "Unable to access the camera.",
        );
      }

      setFaceStatus("error");
      setFaceMessage("Camera could not be started.");

    } finally {
      if (mountedRef.current) {
        setCameraLoading(false);
      }
    }
  };

  // --------------------------------------------------
  // MARK ATTENDANCE USING FACE RECOGNITION
  // --------------------------------------------------

  const markAttendance = async (sessionId) => {
    setError("");
    setSuccess("");

    if (!student) {
      return setError(
          "Student information is not available.",
      );
    }

    if (!student.faceRegistered) {
      return setError(
          "Face recognition is not registered for your account.",
      );
    }

    if (!streamRef.current) {
      return setError(
          "Please start the camera first.",
      );
    }

    if (faceStatusRef.current !== "ready") {
      return setError(
          "Please start the camera before marking attendance.",
      );
    }

    setMarkingId(sessionId);

    try {
      // Capture a fresh camera frame.
      const blob = await captureImage();

      if (!mountedRef.current) return;

      if (!streamRef.current) {
        setError(
            "Please keep the camera active while marking attendance.",
        );
        return;
      }

      // Prepare multipart image request.
      const form = new FormData();

      form.append(
          "image",
          blob,
          "attendance.jpg",
      );

      // Existing Spring Boot endpoint:
      // POST /api/attendance/face/{sessionId}
      const response = await api.post(
          `/attendance/face/${sessionId}`,
          form,
      );

      if (!mountedRef.current) return;

      setSuccess(
          messageFrom(
              response,
              "Attendance marked successfully.",
          ),
      );

      // Remove the completed session from the current list.
      queryClient.setQueryData(
          ["student", "attendance"],
          (prev) =>
              prev
                  ? {
                    ...prev,
                    sessions: prev.sessions.filter(
                        (session) => session.id !== sessionId,
                    ),
                  }
                  : prev,
      );

      // Refresh dashboard and attendance information.
      void queryClient.invalidateQueries({
        queryKey: ["student", "dashboard"],
      });

      void queryClient.invalidateQueries({
        queryKey: ["attendance", "me"],
      });

    } catch (err) {
      if (!mountedRef.current) return;

      setError(
          errorMessage(
              err,
              "Unable to mark attendance.",
          ),
      );

    } finally {
      if (mountedRef.current) {
        setMarkingId(null);
      }
    }
  };

  const ui = STATUS_UI[faceStatus];

  // --------------------------------------------------
  // PAGE UI
  // --------------------------------------------------

  return (
      <Page>
        <PageHeader
            eyebrow="Attendance"
            title="Mark attendance"
            description="Use face recognition to mark your attendance for an active class."
            actions={
              <Button
                  variant="outline"
                  onClick={() => void data.refetch()}
                  disabled={data.isFetching}
              >
                <RefreshCw
                    className={
                      data.isFetching ? "animate-spin" : ""
                    }
                />{" "}
                Refresh
              </Button>
            }
        />

        {data.isError && (
            <ErrorState
                message={errorMessage(
                    data.error,
                    "Failed to load attendance information.",
                )}
                onRetry={() => void data.refetch()}
            />
        )}

        {error && (
            <InlineAlert
                tone="destructive"
                onDismiss={() => setError("")}
            >
              {error}
            </InlineAlert>
        )}

        {success && (
            <InlineAlert onDismiss={() => setSuccess("")}>
              {success}
            </InlineAlert>
        )}

        <div className="grid gap-4 lg:grid-cols-12">

          {/* CAMERA PANEL */}

          <Panel
              className="lg:col-span-7"
              title="Face recognition"
              description="Position your face clearly inside the camera frame."
              actions={
                student?.faceRegistered ? (
                    <Badge variant="success">
                      <ShieldCheck /> Face registered
                    </Badge>
                ) : student ? (
                    <Badge variant="warning">
                      Face not registered
                    </Badge>
                ) : null
              }
          >
            <div className="relative aspect-[4/3] overflow-hidden rounded-lg border bg-foreground">

              <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className={cn(
                      "h-full w-full -scale-x-100 object-cover transition-opacity duration-200",
                      cameraOn ? "opacity-100" : "opacity-0",
                  )}
              />

              {!cameraOn && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-secondary text-slate-blue">
                <span className="flex size-14 items-center justify-center rounded-full bg-card shadow-panel">
                  {cameraLoading ? (
                      <Loader2 className="size-6 animate-spin" />
                  ) : (
                      <VideoOff className="size-6" />
                  )}
                </span>

                    <p className="text-sm font-medium">
                      {cameraLoading
                          ? "Starting camera…"
                          : "Camera is not active"}
                    </p>
                  </div>
              )}

              {cameraOn && (
                  <div
                      aria-hidden
                      className={cn(
                          "pointer-events-none absolute left-1/2 top-1/2 h-[62%] w-[42%] -translate-x-1/2 -translate-y-1/2 rounded-[45%] border-2 border-dashed transition-all duration-200",
                          faceStatus === "ready"
                              ? "border-success"
                              : "border-primary-foreground/60",
                      )}
                  />
              )}
            </div>

            <canvas
                ref={canvasRef}
                className="hidden"
            />

            {cameraError && (
                <div className="mt-4">
                  <InlineAlert tone="destructive">
                    {cameraError}
                  </InlineAlert>
                </div>
            )}

            {cameraOn && (
                <div
                    className={cn(
                        "mt-4 flex animate-rise items-start gap-3 rounded-lg border p-3.5",
                        ui.tone,
                    )}
                >
                  <ui.icon
                      className={cn(
                          "mt-0.5 size-5 shrink-0",
                          faceStatus === "checking" &&
                          "animate-spin",
                      )}
                  />

                  <div className="min-w-0 text-sm">
                    <p className="font-semibold">
                      {ui.title}
                    </p>

                    <p className="text-foreground/80">
                      {faceMessage}
                    </p>
                  </div>
                </div>
            )}

            <div className="mt-4">
              {cameraOn ? (
                  <Button
                      variant="outline"
                      className="w-full"
                      onClick={stopCamera}
                  >
                    <CameraOff /> Stop camera
                  </Button>
              ) : (
                  <Button
                      className="w-full"
                      size="lg"
                      onClick={startCamera}
                      disabled={cameraLoading}
                  >
                    {cameraLoading ? (
                        <Loader2 className="animate-spin" />
                    ) : (
                        <Camera />
                    )}

                    {cameraLoading
                        ? "Starting camera…"
                        : "Start camera"}
                  </Button>
              )}
            </div>
          </Panel>

          {/* ACTIVE ATTENDANCE SESSIONS */}

          <Panel
              className="lg:col-span-5"
              title="Active attendance"
              description="Attendance sessions currently available for your courses."
              bodyClassName="space-y-3"
          >
            {data.isLoading ? (
                Array.from({ length: 2 }).map((_, i) => (
                    <Skeleton
                        key={i}
                        className="h-36 rounded-lg"
                    />
                ))
            ) : sessions.length === 0 ? (
                <EmptyState
                    icon={CheckCircle2}
                    title="No active attendance"
                    description="There are currently no open attendance sessions for your courses."
                />
            ) : (
                sessions.map((s) => {
                  const marking = markingId === s.id;

                  return (
                      <div
                          key={s.id}
                          className="animate-rise rounded-lg border bg-background p-4"
                      >
                        <div className="mb-2 flex items-center justify-between">
                          <Badge variant="success">
                            <CircleDot className="animate-pulse" /> Live
                          </Badge>

                          <span className="font-mono text-xs text-muted-foreground">
                      Session #{s.id}
                    </span>
                        </div>

                        <p className="font-semibold">
                          Course #{s.courseId}
                        </p>

                        <p className="text-xs text-muted-foreground">
                          {formatDate(s.attendanceDate)} · Started{" "}
                          {formatTime(s.startedAt)}
                        </p>

                        <Button
                            className="mt-3 w-full"
                            onClick={() => void markAttendance(s.id)}
                            disabled={
                                faceStatus !== "ready" ||
                                marking ||
                                !student?.faceRegistered
                            }
                        >
                          {marking ? (
                              <Loader2 className="animate-spin" />
                          ) : (
                              <ScanFace />
                          )}

                          {marking
                              ? "Recognizing…"
                              : faceStatus === "ready"
                                  ? "Mark attendance"
                                  : "Waiting for camera…"}
                        </Button>
                      </div>
                  );
                })
            )}
          </Panel>
        </div>
      </Page>
  );
}
