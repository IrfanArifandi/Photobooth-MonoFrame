import { useCallback, useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { VortexHero } from './components/VortexHero';
import { HomeDashboard } from './components/HomeDashboard';
import { TemplatePicker } from './components/TemplatePicker';
import { CameraPermission, type CameraErrorKind } from './components/CameraPermission';
import { CameraCapture } from './components/CameraCapture';
import { ReviewEditor } from './components/ReviewEditor';
import { ResultView } from './components/ResultView';
import { GalleryView } from './components/GalleryView';
import { STRIP_TEMPLATES } from './lib/templates';
import {
  exportStripPng,
  fileToNormalizedDataUrl,
} from './lib/canvasExport';
import { deleteSavedStrip, listSavedStrips, saveStrip } from './lib/galleryStore';
import type { AppScreen, FilterId, SavedStrip, StripTemplate } from './types';

function emptySlots(count: number): (string | null)[] {
  return Array.from({ length: count }, () => null);
}

export function App() {
  const [screen, setScreen] = useState<AppScreen>('home');
  const [template, setTemplate] = useState<StripTemplate>(STRIP_TEMPLATES[0]);
  const [filterId, setFilterId] = useState<FilterId>(STRIP_TEMPLATES[0].defaultFilter);
  const [frameId, setFrameId] = useState<string>(STRIP_TEMPLATES[0].defaultFrameId);
  const [caption, setCaption] = useState<string>(STRIP_TEMPLATES[0].footerLabel);
  const [doubleSheet, setDoubleSheet] = useState<boolean>(Boolean(STRIP_TEMPLATES[0].supportsDoubleSheet));
  const [photos, setPhotos] = useState<(string | null)[]>(() => emptySlots(STRIP_TEMPLATES[0].slotCount));

  // Camera state
  const streamRef = useRef<MediaStream | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [canSwitchCamera, setCanSwitchCamera] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<CameraErrorKind>(null);
  const [isRequestingCamera, setIsRequestingCamera] = useState<boolean>(false);
  const [captureSlotIndex, setCaptureSlotIndex] = useState<number>(0);
  const [retakeOnly, setRetakeOnly] = useState<boolean>(false);

  // Result & local gallery state
  const [finalDataUrl, setFinalDataUrl] = useState<string>('');
  const [finalFilename, setFinalFilename] = useState<string>('monoframe.png');
  const [gallery, setGallery] = useState<SavedStrip[]>([]);

  useEffect(() => {
    listSavedStrips().then(setGallery).catch(() => {});
  }, []);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setStream(null);
  }, []);

  // Stop camera automatically when leaving camera screen
  useEffect(() => {
    if (screen !== 'camera') {
      stopCameraStream();
    }
  }, [screen, stopCameraStream]);

  // Cleanup on unmount
  useEffect(() => {
    return () => stopCameraStream();
  }, [stopCameraStream]);

  // Scroll to top when changing screens
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [screen]);

  const applyTemplate = useCallback(
    (
      tpl: StripTemplate,
      resetPhotos = true,
      preset?: { filterId?: FilterId; frameId?: string },
    ) => {
      setTemplate(tpl);
      setFilterId(preset?.filterId ?? tpl.defaultFilter);
      setFrameId(preset?.frameId ?? tpl.defaultFrameId);
      setCaption(tpl.footerLabel);
      setDoubleSheet(Boolean(tpl.supportsDoubleSheet));
      if (resetPhotos) {
        setPhotos(emptySlots(tpl.slotCount));
        setCaptureSlotIndex(0);
        setRetakeOnly(false);
      }
    },
    [],
  );

  const openCameraWithMode = useCallback(
    async (mode: 'user' | 'environment'): Promise<boolean> => {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setCameraError('missing');
        return false;
      }

      setIsRequestingCamera(true);
      setCameraError(null);

      try {
        stopCameraStream();
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });

        streamRef.current = mediaStream;
        setStream(mediaStream);
        setFacingMode(mode);

        // Detect whether device has multiple video inputs
        if (navigator.mediaDevices.enumerateDevices) {
          const devices = await navigator.mediaDevices.enumerateDevices();
          const videoInputs = devices.filter((d) => d.kind === 'videoinput');
          setCanSwitchCamera(videoInputs.length > 1);
        }

        setIsRequestingCamera(false);
        return true;
      } catch (err) {
        setIsRequestingCamera(false);
        const name = (err as DOMException)?.name;
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setCameraError('denied');
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setCameraError('missing');
        } else {
          setCameraError('unknown');
        }
        return false;
      }
    },
    [stopCameraStream],
  );

  const handleRequestCamera = useCallback(async () => {
    const ok = await openCameraWithMode(facingMode);
    if (ok) {
      setScreen('camera');
    }
  }, [facingMode, openCameraWithMode]);

  const handleSwitchCamera = useCallback(async () => {
    const nextMode = facingMode === 'user' ? 'environment' : 'user';
    await openCameraWithMode(nextMode);
  }, [facingMode, openCameraWithMode]);

  const handleUploadBatch = useCallback(
    async (fileList: FileList) => {
      const files = Array.from(fileList).slice(0, template.slotCount);
      const next = emptySlots(template.slotCount);
      for (let i = 0; i < files.length; i++) {
        try {
          next[i] = await fileToNormalizedDataUrl(files[i]);
        } catch {
          // Skip unreadable image
        }
      }
      if (next.some(Boolean)) {
        setPhotos(next);
        setRetakeOnly(false);
        setScreen('review');
      }
    },
    [template.slotCount],
  );

  const handleCapturePhoto = useCallback((slotIndex: number, dataUrl: string) => {
    setPhotos((prev) => {
      const next = [...prev];
      next[slotIndex] = dataUrl;
      return next;
    });
  }, []);

  const handleRetakeSlot = useCallback(
    async (slotIndex: number) => {
      setCaptureSlotIndex(slotIndex);
      setRetakeOnly(true);
      const ok = await openCameraWithMode(facingMode);
      if (ok) {
        setScreen('camera');
      } else {
        setScreen('permission');
      }
    },
    [facingMode, openCameraWithMode],
  );

  const handleReplaceSlotFile = useCallback(async (slotIndex: number, file: File) => {
    try {
      const dataUrl = await fileToNormalizedDataUrl(file);
      setPhotos((prev) => {
        const next = [...prev];
        next[slotIndex] = dataUrl;
        return next;
      });
    } catch {
      // Ignore unreadable file
    }
  }, []);

  const handleFinishReview = useCallback(async () => {
    const now = Date.now();
    const { dataUrl, filename } = await exportStripPng({
      template,
      photos,
      filterId,
      frameId,
      caption,
      doubleSheet,
      timestamp: now,
      width: 1080,
    });
    setFinalDataUrl(dataUrl);
    setFinalFilename(filename);

    const record: SavedStrip = {
      id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: now,
      templateId: template.id,
      templateName: template.name,
      slotCount: template.slotCount,
      filterId,
      frameId,
      dataUrl,
    };
    await saveStrip(record);
    setGallery((prev) => [record, ...prev]);
    setScreen('result');
  }, [caption, doubleSheet, filterId, frameId, photos, template]);

  const handleDeleteGalleryItem = useCallback(async (id: string) => {
    await deleteSavedStrip(id);
    setGallery((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleRetakeAll = useCallback(async () => {
    setPhotos(emptySlots(template.slotCount));
    setCaptureSlotIndex(0);
    setRetakeOnly(false);
    setCameraError(null);
    setScreen('permission');
  }, [template.slotCount]);

  return (
    <div className="app-shell">
      <Header
        screen={screen}
        galleryCount={gallery.length}
        onGoHome={() => setScreen('home')}
        onOpenGallery={() => setScreen('gallery')}
      />

      <div key={screen} className="screen-stage">
        {screen === 'home' && (
          <>
            <VortexHero
              templates={STRIP_TEMPLATES}
              onUseTemplate={(tpl) => {
                applyTemplate(tpl);
                setCameraError(null);
                setScreen('permission');
              }}
              onStartQuick={() => {
                applyTemplate(STRIP_TEMPLATES[0]);
                setCameraError(null);
                setScreen('templates');
              }}
              onBrowseTemplates={() => {
                const el = document.getElementById('koleksi-template');
                if (el) {
                  el.scrollIntoView({ behavior: 'smooth' });
                } else {
                  setScreen('templates');
                }
              }}
            />
            <HomeDashboard
              templates={STRIP_TEMPLATES}
              gallery={gallery}
              onUseTemplate={(tpl, preset) => {
                applyTemplate(tpl, true, preset);
                setCameraError(null);
                setScreen('permission');
              }}
              onStartQuick={() => {
                applyTemplate(STRIP_TEMPLATES[0]);
                setCameraError(null);
                setScreen('templates');
              }}
              onOpenGallery={() => setScreen('gallery')}
            />
          </>
        )}

        {screen === 'templates' && (
          <TemplatePicker
            templates={STRIP_TEMPLATES}
            selectedTemplate={template}
            onSelect={(tpl) => applyTemplate(tpl)}
            onContinue={() => {
              setCameraError(null);
              setScreen('permission');
            }}
            onBack={() => setScreen('home')}
          />
        )}

        {screen === 'permission' && (
          <CameraPermission
            template={template}
            errorKind={cameraError}
            isRequesting={isRequestingCamera}
            onRequestCamera={handleRequestCamera}
            onUploadFiles={handleUploadBatch}
            onBack={() => setScreen('templates')}
          />
        )}

        {screen === 'camera' && (
          <CameraCapture
            template={template}
            stream={stream}
            photos={photos}
            initialSlotIndex={captureSlotIndex}
            retakeOnly={retakeOnly}
            onCapturePhoto={handleCapturePhoto}
            onSwitchCamera={handleSwitchCamera}
            canSwitchCamera={canSwitchCamera}
            onComplete={() => {
              setRetakeOnly(false);
              setScreen('review');
            }}
            onBack={() => {
              if (retakeOnly) {
                setRetakeOnly(false);
                setScreen('review');
              } else {
                setScreen('permission');
              }
            }}
            onCameraLost={() => {
              setCameraError('unknown');
              setScreen('permission');
            }}
          />
        )}

        {screen === 'review' && (
          <ReviewEditor
            template={template}
            photos={photos}
            filterId={filterId}
            frameId={frameId}
            caption={caption}
            doubleSheet={doubleSheet}
            onChangeFilter={setFilterId}
            onChangeFrame={setFrameId}
            onChangeCaption={setCaption}
            onChangeDoubleSheet={setDoubleSheet}
            onRetakeSlot={handleRetakeSlot}
            onReplaceSlotFile={handleReplaceSlotFile}
            onFinish={handleFinishReview}
            onRetakeAll={handleRetakeAll}
          />
        )}

        {screen === 'result' && (
          <ResultView
            template={template}
            filterId={filterId}
            frameId={frameId}
            finalDataUrl={finalDataUrl}
            finalFilename={finalFilename}
            onBackToReview={() => setScreen('review')}
            onPhotoAgain={handleRetakeAll}
            onOpenGallery={() => setScreen('gallery')}
          />
        )}

        {screen === 'gallery' && (
          <GalleryView
            items={gallery}
            onDelete={handleDeleteGalleryItem}
            onStartPhoto={() => setScreen('templates')}
            onBack={() => setScreen('home')}
          />
        )}
      </div>
    </div>
  );
}

export default App;
