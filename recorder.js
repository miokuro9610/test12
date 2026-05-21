// 録画専用（record.html のみで読み込む）
const RECORD_DURATION_MS = 10000;
const RECORD_FPS = 30;
const OUTPUT_FILENAME = "testAAAAA.webm";

let mediaRecorder = null;
let chunks = [];
let recordTimer = null;

function getMimeType() {
  const types = [
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
  ];
  for (const type of types) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return "";
}

function startRecording() {
  chunks = [];

  const stream = cnv.elt.captureStream(RECORD_FPS);
  const mimeType = getMimeType();
  const options = mimeType ? { mimeType } : {};

  mediaRecorder = new MediaRecorder(stream, options);

  mediaRecorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) {
      chunks.push(event.data);
    }
  };

  mediaRecorder.onstop = () => {
    downloadWebm();
    if (typeof noLoop === "function") {
      noLoop();
    }
  };

  mediaRecorder.start();
}

function stopRecording() {
  if (recordTimer) {
    clearTimeout(recordTimer);
    recordTimer = null;
  }
  if (mediaRecorder && mediaRecorder.state !== "inactive") {
    mediaRecorder.stop();
  }
}

function downloadWebm() {
  const blob = new Blob(chunks, { type: "video/webm" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = OUTPUT_FILENAME;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function waitForCanvasAndRecord() {
  const check = setInterval(() => {
    if (typeof cnv !== "undefined" && cnv && cnv.elt) {
      clearInterval(check);
      startRecording();
      recordTimer = setTimeout(() => {
        stopRecording();
      }, RECORD_DURATION_MS);
    }
  }, 100);
}

window.addEventListener("load", () => {
  waitForCanvasAndRecord();
});
