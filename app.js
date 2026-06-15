const video = document.getElementById('video');
const captureBtn = document.getElementById('capture-btn');
const output = document.getElementById('output');

// Register PWA service worker lifecycle hooks
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js')
      .then(reg => console.log('Service Worker registered successfully:', reg.scope))
      .catch(err => console.error('Service Worker registration failed:', err));
  });
}

// OpenCV framework presence flag verification
if (typeof cv !== 'undefined') {
  output.textContent = "Engine Ready. Position pass inside frame and scan.";
} else {
  document.getElementById('opencv-src').addEventListener('load', () => {
    output.textContent = "Engine Ready. Position pass inside frame and scan.";
  });
}

// Initialize performance-tuned mobile back camera profile
async function initCamera() {
  try {
    const constraints = {
      video: { 
        facingMode: 'environment',
        width: { ideal: 960 }, 
        height: { ideal: 540 },
        frameRate: { ideal: 30 }
      },
      audio: false
    };

    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    video.srcObject = stream;
    
    // Request hardware focus optimizations if supported by device profile
    const track = stream.getVideoTracks()[0];
    const capabilities = track.getCapabilities ? track.getCapabilities() : {};
    
    if (capabilities.focusMode && capabilities.focusMode.includes('continuous')) {
      await track.applyConstraints({
        advanced: [{ focusMode: 'continuous' }]
      });
    }
  } catch (err) {
    output.textContent = "Camera Error: Please grant camera permissions and ensure you are using HTTPS.\n\nDetails: " + err.message;
  }
}

// Multi-step OpenCV preprocessing pipeline for scanning reliability
function processFrameWithOpenCV() {
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = video.videoWidth;
  srcCanvas.height = video.videoHeight;
  const ctx = srcCanvas.getContext('2d');
  ctx.drawImage(video, 0, 0, srcCanvas.width, srcCanvas.height);

  let src = cv.imread(srcCanvas);
  let dst = new cv.Mat();

  // Step 1: Grayscale color space mapping
  cv.cvtColor(src, src, cv.COLOR_RGBA2GRAY, 0);

  // Step 2: Adaptive Binarization (Smashes shadows and overhead glares)
  cv.adaptiveThreshold(src, dst, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY, 11, 2);

  // Step 3: Bilateral filter to sharpen text tracking structures
  let finalMat = new cv.Mat();
  cv.bilateralFilter(dst, finalMat, 9, 75, 75);

  const outCanvas = document.createElement('canvas');
  cv.imshow(outCanvas, finalMat);

  // Explicitly free WebAssembly memory pointers to prevent memory leaks on mobile
  src.delete();
  dst.delete();
  finalMat.delete();

  return outCanvas;
}

// Native Hardware Barcode API Engine (Google Play Services Accelerated)
async function detectAndroidBarcode(canvas) {
  if ('BarcodeDetector' in window) {
    try {
      const detector = new BarcodeDetector({ formats: ['pdf417', 'qr_code', 'aztec'] });
      const barcodes = await detector.detect(canvas);
      if (barcodes.length > 0) {
        return parseIATABCBP(barcodes[0].rawValue);
      }
    } catch (e) {
      console.warn("Native Barcode engine execution error: ", e);
    }
  }
  return null; 
}

// Zero-cost structural IATA BCBP string slicing decoder
function parseIATABCBP(rawString) {
  if (rawString.startsWith('M1') || rawString.includes('E1')) {
    try {
      const name = rawString.substring(2, 22).trim();
      const pnr = rawString.substring(23, 29).trim();
      const fromAir = rawString.substring(29, 32).trim();
      const toAir = rawString.substring(32, 35).trim();
      const carrier = rawString.substring(35, 38).trim();
      const flightNum = rawString.substring(38, 43).trim();
      const seat = rawString.substring(49, 53).trim();

      return `[✓ NATIVE IATA BARCODE DECODED]\n-------------------------\nPassenger: ${name}\nPNR Record: ${pnr}\nFlight: ${carrier}${flightNum}\nRoute: ${fromAir} ➔ ${toAir}\nSeat Allocation: ${seat}\n\n[Raw Data Link]: ${rawString}`;
    } catch (err) {
      return `[Barcode Parsed - Variant Format]:\n${rawString}`;
    }
  }
  return `[Barcode Decoded]:\n${rawString}`;
}

// Hardware Trigger Event Handler
captureBtn.addEventListener('click', async () => {
  if (typeof cv === 'undefined' || !cv.Mat) {
    output.textContent = "Error: OpenCV core structures are still loading. Please wait a moment.";
    return;
  }

  output.textContent = "Analyzing frame elements with OpenCV matrix sweeps...";
  
  const cleanCanvas = processFrameWithOpenCV();
  
  // Create compressed WebP payload asset (~20KB)
  const optimizedWebPDataUrl = cleanCanvas.toDataURL('image/webp', 0.40);
  const kbSize = Math.round(optimizedWebPDataUrl.length / 1024);
  console.log("WebP Matrix Footprint size: ", kbSize, "KB");

  // Fire execution step 1
  let trackingResult = await detectAndroidBarcode(cleanCanvas);

  if (trackingResult) {
    output.textContent = trackingResult;
  } else {
    // Pipeline optimization: Avoid broken client-side OCR iterations.
    // Instead, hand the highly optimized 20KB asset down to a processing endpoint.
    output.textContent = `[✓ Frame Pre-processed Successfully]\n\nBarcode obscured or unreadable.\n\nOptimized Image Asset Size: ${kbSize} KB.\n\nReady to pass to secure serverless LLM/Vision APIs with minimal token overhead.`;
  }
});

window.addEventListener('DOMContentLoaded', initCamera);