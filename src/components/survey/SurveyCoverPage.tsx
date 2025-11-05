import { useState, useRef } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { MessageSquare, ArrowRight, Shield, UserX, UserCheck, Play, Pause } from "lucide-react"
import type { Survey } from "@/types"
import { sanitizeHtml } from "@/lib/utils"

interface SurveyCoverPageProps {
  survey: Survey
  onStart: () => void
}

// Helper function to convert YouTube URL to embed format
const getYouTubeEmbedUrl = (url: string): string | null => {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
    /youtube\.com\/watch\?.*v=([^&\n?#]+)/,
  ];
  
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match && match[1]) {
      // YouTube embed parameters to minimize controls:
      // - controls=0: Hide all controls (video is still clickable to play/pause)
      // - modestbranding=1: Remove YouTube logo from controls
      // - rel=0: Don't show related videos
      // - fs=0: Disable fullscreen button
      // - iv_load_policy=3: Don't show video annotations
      // - cc_load_policy=0: Don't show closed captions by default
      // - playsinline=1: Play inline on mobile
      // Note: YouTube doesn't allow hiding the progress bar completely, but controls=0 removes the control overlay
      return `https://www.youtube.com/embed/${match[1]}?modestbranding=1&rel=0&controls=0&fs=0&iv_load_policy=3&cc_load_policy=0&playsinline=1`;
    }
  }
  
  return null;
};

// Helper function to convert Vimeo URL to embed format
const getVimeoEmbedUrl = (url: string): string | null => {
  const patterns = [
    /vimeo\.com\/(\d+)/,
    /vimeo\.com\/embed\/(\d+)/,
  ];
  
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match && match[1]) {
      return `https://player.vimeo.com/video/${match[1]}?title=0&byline=0&portrait=0&controls=1`;
    }
  }
  
  return null;
};

// Custom video player with only play/pause controls
function VideoPlayer({ src }: { src: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const lastTimeRef = useRef(0);

  // Check if it's a YouTube or Vimeo URL
  const youtubeEmbedUrl = getYouTubeEmbedUrl(src);
  const vimeoEmbedUrl = getVimeoEmbedUrl(src);

  // If it's YouTube or Vimeo, use iframe embed
  if (youtubeEmbedUrl || vimeoEmbedUrl) {
    return (
      <div className="relative w-full max-w-4xl mx-auto rounded-xl shadow-lg overflow-hidden bg-black">
        <div className="relative w-full" style={{ paddingBottom: '56.25%' }}> {/* 16:9 aspect ratio */}
          <iframe
            src={youtubeEmbedUrl || vimeoEmbedUrl || ''}
            className="absolute top-0 left-0 w-full h-full"
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen={false}
            title="Video player"
            style={{ pointerEvents: 'auto' }}
          />
        </div>
        <style>{`
          iframe {
            border-radius: 0.75rem;
          }
        `}</style>
      </div>
    );
  }

  // For direct video files, use custom player
  const handlePlayPause = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
        setIsPlaying(false);
      } else {
        videoRef.current.play();
        setIsPlaying(true);
      }
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const currentTime = videoRef.current.currentTime;
      // Update last known time only if it's a normal progression (not a seek)
      if (Math.abs(currentTime - lastTimeRef.current) <= 1.5 || lastTimeRef.current === 0) {
        lastTimeRef.current = currentTime;
      } else {
        // User tried to seek, reset to last position
        videoRef.current.currentTime = lastTimeRef.current;
      }
    }
  };

  const handleSeeking = () => {
    if (videoRef.current && lastTimeRef.current > 0) {
      // Prevent seeking by resetting
      videoRef.current.currentTime = lastTimeRef.current;
    }
  };

  const handleSeeked = () => {
    if (videoRef.current && lastTimeRef.current > 0) {
      // Reset to last known position
      videoRef.current.currentTime = lastTimeRef.current;
    }
  };

  return (
    <div 
      className="relative w-full max-w-4xl mx-auto rounded-xl shadow-lg overflow-hidden bg-black group"
      onMouseEnter={() => setShowControls(true)}
      onMouseLeave={() => !isPlaying && setShowControls(true)}
    >
      <video
        ref={videoRef}
        src={src}
        className="w-full h-auto"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onTimeUpdate={handleTimeUpdate}
        onSeeking={handleSeeking}
        onSeeked={handleSeeked}
        controls={false}
        disablePictureInPicture
        controlsList="nodownload nofullscreen noremoteplayback"
        style={{ pointerEvents: 'none' }}
      />
      
      {/* Custom play/pause button overlay */}
      {(showControls || !isPlaying) && (
        <div 
          className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/30 transition-colors"
          onClick={handlePlayPause}
        >
          <Button
            type="button"
            variant="ghost"
            size="lg"
            onClick={handlePlayPause}
            className="rounded-full w-16 h-16 bg-black/60 hover:bg-black/80 text-white border-2 border-white/40 hover:border-white/60 shadow-lg z-10"
          >
            {isPlaying ? (
              <Pause className="w-8 h-8" fill="currentColor" />
            ) : (
              <Play className="w-8 h-8 ml-1" fill="currentColor" />
            )}
          </Button>
        </div>
      )}

      <style>{`
        video::-webkit-media-controls {
          display: none !important;
        }
        video::-webkit-media-controls-enclosure {
          display: none !important;
        }
      `}</style>
    </div>
  );
}

export function SurveyCoverPage({ survey, onStart }: SurveyCoverPageProps) {
  return (
    <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200 shadow-xl">
      <CardContent className="pt-12 pb-12">
        <div className="text-center space-y-6 max-w-2xl mx-auto">
          <div className="flex justify-center">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg">
              <MessageSquare className="w-10 h-10 text-white" />
            </div>
          </div>

          <div className="space-y-4">
            <h1 className="text-4xl font-bold text-slate-900">{survey.title}</h1>
            {survey.description && (
              <p className="text-xl text-slate-600">{survey.description}</p>
            )}
          </div>

          {survey.coverMessage && (
            <div className="mt-8 p-8 bg-white/80 rounded-xl backdrop-blur-sm border border-white/50 shadow-sm">
              <div 
                className="text-slate-700 leading-relaxed text-lg prose prose-lg max-w-none prose-p:my-2 prose-ul:my-2 prose-ol:my-2 prose-li:my-1 prose-a:text-blue-600 prose-a:underline"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(survey.coverMessage) }}
              />
            </div>
          )}

          {(() => {
            const coverMedia = (survey as any).coverMedia || (survey as any).cover_media;
            if (!coverMedia) return null;

            let mediaData: { type?: string; source?: string; url?: string };
            try {
              mediaData = typeof coverMedia === 'string' ? JSON.parse(coverMedia) : coverMedia;
            } catch {
              // If it's just a URL string
              mediaData = { type: 'image', source: 'url', url: coverMedia };
            }

            if (!mediaData.url) return null;

            // Resolve relative URLs to absolute URLs
            let mediaUrl = mediaData.url;
            
            // Fix URLs that incorrectly include /api/uploads (should be just /uploads)
            if (mediaUrl && mediaUrl.includes('/api/uploads/')) {
              mediaUrl = mediaUrl.replace('/api/uploads/', '/uploads/');
            }
            
            // Also fix URLs that have full localhost:3001/api/uploads
            if (mediaUrl && mediaUrl.includes('localhost:3001/api/uploads/')) {
              mediaUrl = mediaUrl.replace('localhost:3001/api/uploads/', `${window.location.hostname}:3001/uploads/`);
            }
            
            if (mediaUrl && mediaUrl.startsWith('/')) {
              // Use current origin (works for both localhost and network IP)
              mediaUrl = `${window.location.origin}${mediaUrl}`;
            } else if (mediaUrl && !mediaUrl.startsWith('http')) {
              // If it's a relative path but doesn't start with /, make it absolute
              mediaUrl = `${window.location.origin}/${mediaUrl}`;
            } else if (mediaUrl && mediaUrl.includes('localhost:3001')) {
              // Replace localhost with current hostname for network access
              mediaUrl = mediaUrl.replace('localhost', window.location.hostname);
            }

            return (
              <div className="mt-8">
                {mediaData.type === 'image' ? (
                  <img
                    src={mediaUrl}
                    alt="Survey cover"
                    className="w-full max-w-4xl mx-auto rounded-xl shadow-lg"
                    onError={(e) => {
                      console.error('Failed to load image:', mediaUrl);
                      console.error('Original media data:', mediaData);
                    }}
                  />
                ) : (
                  <VideoPlayer src={mediaUrl} />
                )}
              </div>
            );
          })()}

          {/* Privacy/Confidentiality Information */}
          <div className="mt-8 space-y-3">
            <div className={`p-4 rounded-lg border-2 ${
              survey.isAnonymous !== false 
                ? 'bg-purple-50 border-purple-200' 
                : 'bg-blue-50 border-blue-200'
            }`}>
              <div className="flex items-start gap-3">
                {survey.isAnonymous !== false ? (
                  <UserX className="h-5 w-5 text-purple-600 mt-0.5 flex-shrink-0" />
                ) : (
                  <UserCheck className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                )}
                <div className="flex-1 text-left">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge 
                      className={
                        survey.isAnonymous !== false 
                          ? 'bg-purple-100 text-purple-800 border-purple-300' 
                          : 'bg-blue-100 text-blue-800 border-blue-300'
                      }
                    >
                      {survey.isAnonymous !== false ? 'Anonymous Survey' : 'Non-Anonymous Survey'}
                    </Badge>
                  </div>
                  <p className="text-sm text-slate-700">
                    {survey.isAnonymous !== false ? (
                      <>Your responses will be collected <strong>anonymously</strong>. Your identity will not be linked to your responses.</>
                    ) : (
                      <>Your responses may be linked to your account for follow-up purposes, but all responses are treated with strict confidentiality.</>
                    )}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-green-50 border-2 border-green-200">
              <div className="flex items-start gap-3">
                <Shield className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                <div className="flex-1 text-left">
                  <p className="text-sm font-medium text-green-900 mb-1">Confidentiality Guarantee</p>
                  <p className="text-sm text-green-700">
                    All survey responses are treated with strict confidentiality. Your feedback is important and will be used to improve workplace experience.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-10 space-y-4">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/60 rounded-full text-sm text-slate-600">
              <span>⏱️</span>
              <span>This survey takes approximately 5-10 minutes to complete</span>
            </div>
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/60 rounded-full text-sm text-slate-600">
              <span>💾</span>
              <span>Your progress will be saved automatically</span>
            </div>
          </div>

          <div className="mt-10">
            <Button
              size="lg"
              onClick={onStart}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-8 py-6 text-lg shadow-lg hover:shadow-xl transition-all"
            >
              Start Survey
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

