import { useRef } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import type { StripTemplate } from '../types';

export type CameraErrorKind = 'denied' | 'missing' | 'unknown' | null;

interface CameraPermissionProps {
  template: StripTemplate;
  errorKind: CameraErrorKind;
  isRequesting: boolean;
  onRequestCamera: () => void;
  onUploadFiles: (files: FileList) => void;
  onBack: () => void;
}

export function CameraPermission({
  template,
  errorKind,
  isRequesting,
  onRequestCamera,
  onUploadFiles,
  onBack,
}: CameraPermissionProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const errorMessage =
    errorKind === 'denied'
      ? 'Kamera belum diizinkan. Aktifkan lewat ikon di bilah alamat, lalu coba lagi.'
      : errorKind === 'missing'
        ? 'Kamera tidak ditemukan di perangkat ini. Anda tetap bisa membuat strip dengan mengunggah foto.'
        : errorKind === 'unknown'
          ? 'Kamera belum bisa dibuka sekarang. Pastikan tidak sedang dipakai aplikasi lain, lalu coba lagi atau unggah foto.'
          : null;

  return (
    <main className="centered-panel-wrap">
      <div className="permission-panel">
        <div>
          <button type="button" className="btn-ghost" onClick={onBack} style={{ marginLeft: -12 }}>
            <ArrowLeft size={18} strokeWidth={2} aria-hidden="true" />
            <span>Pilih template lain</span>
          </button>
        </div>

        <div className="permission-icon-wrap" aria-hidden="true">
          <Camera size={28} strokeWidth={1.9} />
        </div>

        <div>
          <h1 className="page-title" style={{ fontSize: 'clamp(1.75rem, 4vw, 2.35rem)' }}>
            Siapkan kamera Anda
          </h1>
          <p className="page-lead" style={{ marginTop: 8 }}>
            MonoFrame membutuhkan akses kamera untuk mengambil {template.slotCount} foto pada template{' '}
            <strong style={{ color: 'var(--text)' }}>{template.name}</strong>.
          </p>
        </div>

        <ul className="permission-points">
          <li>
            <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />
            <span>Hitung mundur otomatis agar Anda punya waktu berpose.</span>
          </li>
          <li>
            <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />
            <span>Setiap foto bisa diulangi satu per satu sebelum disimpan.</span>
          </li>
          <li>
            <ShieldCheck size={18} strokeWidth={2} aria-hidden="true" />
            <span>Foto diproses di perangkat dan tidak diunggah ke server.</span>
          </li>
        </ul>

        {errorMessage && (
          <div className="error-banner" role="alert">
            <AlertCircle size={20} strokeWidth={2} aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="permission-actions">
          <button
            type="button"
            className="btn-primary"
            onClick={onRequestCamera}
            disabled={isRequesting}
          >
            <Camera size={18} strokeWidth={2.2} aria-hidden="true" />
            <span>{isRequesting ? 'Meminta izin...' : errorKind ? 'Coba lagi' : 'Izinkan kamera'}</span>
          </button>

          <button
            type="button"
            className="btn-secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={18} strokeWidth={2} aria-hidden="true" />
            <span>Unggah foto</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple={template.slotCount > 1}
            className="sr-only"
            aria-label="Unggah foto dari perangkat"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                onUploadFiles(e.target.files);
                e.target.value = '';
              }
            }}
          />
        </div>

        <p className="privacy-note">
          <ShieldCheck size={16} strokeWidth={2} aria-hidden="true" />
          <span>Tidak punya kamera? Pilih hingga {template.slotCount} foto dari galeri perangkat.</span>
        </p>
      </div>
    </main>
  );
}
