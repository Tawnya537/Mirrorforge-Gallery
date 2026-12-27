import { Film, Image as ImageIcon, Pause, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import { isLocalMediaUrl, resolveLocalMediaUrl } from '../lib/mediaStore';
import type { MediaType } from '../types/artwork';
import { isDirectVideoFile } from '../utils/artworkLogic';

interface MediaRendererProps {
  title: string;
  mediaType: MediaType;
  mediaUrl: string;
  posterUrl?: string;
  durationLabel?: string;
  cameraMotion?: string;
  className?: string;
  interactiveVideo?: boolean;
}

export function MediaRenderer({
  title,
  mediaType,
  mediaUrl,
  posterUrl,
  durationLabel,
  cameraMotion,
  className = '',
  interactiveVideo = false,
}: MediaRendererProps) {
  const [resolvedUrl, setResolvedUrl] = useState<string>(isLocalMediaUrl(mediaUrl) ? '' : mediaUrl);
  const [resolvedMime, setResolvedMime] = useState<string>('');
  const [resolvedPoster, setResolvedPoster] = useState<string>(
    posterUrl && !isLocalMediaUrl(posterUrl) ? posterUrl : '',
  );
  const [hasError, setHasError] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(18);

  useEffect(() => {
    let active = true;
    setHasError(false);

    async function load() {
      if (isLocalMediaUrl(mediaUrl)) {
        const res = await resolveLocalMediaUrl(mediaUrl);
        if (!active) return;
        if (res) {
          setResolvedUrl(res.url);
          setResolvedMime(res.mimeType);
        } else {
          setHasError(true);
        }
      } else {
        setResolvedUrl(mediaUrl);
        setResolvedMime('');
      }

      if (posterUrl && isLocalMediaUrl(posterUrl)) {
        const posterRes = await resolveLocalMediaUrl(posterUrl);
        if (active && posterRes) {
          setResolvedPoster(posterRes.url);
        }
      } else {
        setResolvedPoster(posterUrl || '');
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [mediaUrl, posterUrl]);

  const isActualVideoBinary =
    mediaType === 'video' &&
    (resolvedMime.startsWith('video/') || isDirectVideoFile(resolvedUrl));

  useEffect(() => {
    if (!interactiveVideo || mediaType !== 'video' || isActualVideoBinary || !isPlaying) {
      return;
    }
    const timer = window.setInterval(() => {
      setProgress((prev) => (prev >= 100 ? 0 : prev + 3));
    }, 250);
    return () => window.clearInterval(timer);
  }, [interactiveVideo, mediaType, isActualVideoBinary, isPlaying]);

  if (hasError || !resolvedUrl) {
    return (
      <div
        className={`relative w-full h-full flex flex-col items-center justify-center bg-[#EEF0F4] text-[#525866] p-6 text-center ${className}`}
      >
        {mediaType === 'video' ? (
          <Film className="w-8 h-8 text-[#858C9B] mb-2" aria-hidden="true" />
        ) : (
          <ImageIcon className="w-8 h-8 text-[#858C9B] mb-2" aria-hidden="true" />
        )}
        <p className="text-sm font-medium text-[#111318] line-clamp-2 max-w-[240px]">{title}</p>
        <p className="text-xs text-[#6B7280] mt-1">
          {mediaType === 'video' ? '影像素材暂不可用' : '图像素材暂不可用'}
        </p>
      </div>
    );
  }

  // Case 1: Native HTML5 video file (.mp4 / .webm / local uploaded video)
  if (isActualVideoBinary) {
    return (
      <div className={`relative w-full h-full bg-[#0A0B0E] overflow-hidden ${className}`}>
        <video
          src={resolvedUrl}
          poster={resolvedPoster || undefined}
          controls={interactiveVideo}
          muted={!interactiveVideo}
          loop
          playsInline
          autoPlay={!interactiveVideo}
          onError={() => setHasError(true)}
          className="w-full h-full object-cover"
          aria-label={`${title} 视频播放`}
        />
      </div>
    );
  }

  // Case 2: Interactive cinematic motion reel preview (when video work uses a keyframe still)
  if (mediaType === 'video' && interactiveVideo) {
    const totalSec = parseFloat(durationLabel || '8') || 8;
    const currentSec = ((progress / 100) * totalSec).toFixed(1);

    return (
      <div className={`relative w-full h-full bg-[#0A0B0E] overflow-hidden select-none ${className}`}>
        <img
          src={resolvedUrl}
          alt={title}
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          className={`w-full h-full object-cover ${isPlaying ? 'animate-reel-motion' : ''}`}
        />

        {/* Measured contrast scrim for video controls */}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent pt-12 pb-4 px-5">
          <div className="flex items-center gap-4 text-white">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              aria-label={isPlaying ? '暂停影像预览' : '播放影像预览'}
              className="w-9 h-9 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Play className="w-4 h-4 ml-0.5" aria-hidden="true" />
              )}
            </button>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between text-xs text-white/85 mb-1.5 gap-3">
                <span className="truncate">
                  {cameraMotion ? `镜头运动 · ${cameraMotion}` : '动态关键帧影像预览'}
                </span>
                <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                  {currentSec}s / {totalSec.toFixed(1)}s
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(progress)}
                onChange={(e) => setProgress(Number(e.target.value))}
                aria-label="影像预览时间轴"
                className="w-full h-1 accent-white cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Case 3: Crisp gallery image or video cover frame
  return (
    <div className={`relative w-full h-full bg-[#EEF0F4] overflow-hidden ${className}`}>
      <img
        src={resolvedUrl}
        alt={title}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
      />
      {mediaType === 'video' && (
        <div className="absolute top-3 right-3 bg-black/75 text-white px-2.5 py-1 rounded-md text-xs font-mono tabular-nums flex items-center gap-1.5">
          <Play className="w-3 h-3 fill-current" aria-hidden="true" />
          <span>{durationLabel || '影像'}</span>
        </div>
      )}
    </div>
  );
}
