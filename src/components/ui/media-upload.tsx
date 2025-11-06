import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Upload, Image as ImageIcon, Video, Link as LinkIcon, Camera, X, Play, Pause, Square } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

export type MediaType = 'image' | 'video' | null;
export type MediaSource = 'upload' | 'url' | 'webcam' | null;

export interface CoverMedia {
  type: MediaType;
  source: MediaSource;
  url?: string; // For URL source or uploaded file URL
  file?: File; // For file uploads before they're uploaded
  blob?: Blob; // For webcam recordings
}

interface MediaUploadProps {
  value: CoverMedia | null;
  onChange: (media: CoverMedia | null) => void;
  className?: string;
}

const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_VIDEO_SIZE = 50 * 1024 * 1024; // 50MB

// Helper function to convert YouTube URL to embed format
const getYouTubeEmbedUrl = (url: string): string | null => {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
    /youtube\.com\/watch\?.*v=([^&\n?#]+)/,
  ];
  
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match && match[1]) {
      return `https://www.youtube.com/embed/${match[1]}?modestbranding=1&rel=0&controls=1&playsinline=1`;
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

export function MediaUpload({ value, onChange, className }: MediaUploadProps) {
  const [activeTab, setActiveTab] = useState<MediaSource>(value?.source || 'upload');
  const [webcamStream, setWebcamStream] = useState<MediaStream | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<number | null>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);

  // Cleanup webcam on unmount
  useEffect(() => {
    return () => {
      if (webcamStream) {
        webcamStream.getTracks().forEach(track => track.stop());
      }
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
    };
  }, [webcamStream]);

  // Setup webcam when webcam tab is active
  useEffect(() => {
    if (activeTab === 'webcam' && !webcamStream) {
      startWebcam();
    } else if (activeTab !== 'webcam' && webcamStream) {
      stopWebcam();
    }
  }, [activeTab]);

  const startWebcam = async () => {
    try {
      // Check if getUserMedia is available (modern API)
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        // Modern API - try this first
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { width: 1280, height: 720 }, 
            audio: true 
          });
          setWebcamStream(stream);
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
          return;
        } catch (error: any) {
          // If it fails, try to provide helpful error message
          if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
            toast.error('Camera permission denied. Please allow camera access in your browser settings.');
            return;
          } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
            toast.error('No camera found. Please connect a camera and try again.');
            return;
          } else if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
            toast.error('Camera is already in use by another application.');
            return;
          } else if (error.name === 'OverconstrainedError' || error.name === 'ConstraintNotSatisfiedError') {
            toast.error('Camera does not support the requested settings.');
            return;
          }
          // If other error, continue to fallback
        }
      }

      // Fallback for older browsers or when mediaDevices is not available
      const getUserMedia = (navigator as any).getUserMedia || 
                          (navigator as any).webkitGetUserMedia || 
                          (navigator as any).mozGetUserMedia || 
                          (navigator as any).msGetUserMedia;
      
      if (getUserMedia) {
        // Use legacy API
        getUserMedia.call(
          navigator,
          { video: { width: 1280, height: 720 }, audio: true },
          (stream: MediaStream) => {
            setWebcamStream(stream);
            if (videoRef.current) {
              videoRef.current.srcObject = stream;
            }
          },
          (error: any) => {
            toast.error('Failed to access webcam. Please check permissions.');
            console.error('Webcam error:', error);
          }
        );
        return;
      }

      // If we get here, webcam is not supported
      const isLocalhost = window.location.hostname === 'localhost' || 
                         window.location.hostname === '127.0.0.1';
      const isHTTPS = window.location.protocol === 'https:';
      
      if (!isLocalhost && !isHTTPS) {
        toast.error('Webcam access requires HTTPS or localhost. Please access via https:// or http://localhost:5173');
      } else {
        toast.error('Webcam access is not supported in this browser. Please use a modern browser with camera support.');
      }
    } catch (error: any) {
      toast.error('Failed to access webcam. Please check browser permissions and ensure you are using HTTPS or localhost.');
      console.error('Webcam error:', error);
    }
  };

  const stopWebcam = () => {
    if (webcamStream) {
      webcamStream.getTracks().forEach(track => track.stop());
      setWebcamStream(null);
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsRecording(false);
    setRecordingTime(0);
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
  };

  const startRecording = () => {
    if (!webcamStream) return;

    recordedChunksRef.current = [];
    const mediaRecorder = new MediaRecorder(webcamStream, {
      mimeType: 'video/webm;codecs=vp8,opus'
    });
    
    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        recordedChunksRef.current.push(event.data);
      }
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
      
      // Convert to MP4-like format or keep as webm
      // For now, we'll use webm but the backend should handle conversion if needed
      const url = URL.createObjectURL(blob);
      setVideoPreview(url);
      
      onChange({
        type: 'video',
        source: 'webcam',
        blob: blob,
        url: url
      });
      
      setIsRecording(false);
      setRecordingTime(0);
    };

    mediaRecorderRef.current = mediaRecorder;
    mediaRecorder.start();
    setIsRecording(true);
    setRecordingTime(0);

    // Start timer
    recordingTimerRef.current = window.setInterval(() => {
      setRecordingTime(prev => prev + 1);
    }, 1000);
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
    }
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
  };

  const processFile = (file: File) => {
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');

    if (!isImage && !isVideo) {
      toast.error('Please select an image or video file');
      return;
    }

    const maxSize = isImage ? MAX_IMAGE_SIZE : MAX_VIDEO_SIZE;
    if (file.size > maxSize) {
      toast.error(`File size must be less than ${maxSize / (1024 * 1024)}MB`);
      return;
    }

    if (isVideo && !file.type.includes('mp4')) {
      toast.error('Video must be in MP4 format');
      return;
    }

    const url = URL.createObjectURL(file);
    onChange({
      type: isImage ? 'image' : 'video',
      source: 'upload',
      file: file,
      url: url
    });

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processFile(file);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    
    processFile(file);
  };

  const handleUrlChange = (url: string) => {
    if (!url.trim()) {
      onChange(null);
      return;
    }

    // Allow typing without strict validation - just store the URL
    // Determine type from URL or file extension
    const isImage = /\.(jpg|jpeg|png|gif|webp)(\?|$)/i.test(url);
    const isVideo = /\.(mp4|webm|ogg)(\?|$)/i.test(url) || url.includes('youtube.com') || url.includes('youtu.be') || url.includes('vimeo.com');
    
    onChange({
      type: isImage ? 'image' : (isVideo ? 'video' : null),
      source: 'url',
      url: url
    });
  };

  const handleUrlBlur = (url: string) => {
    if (!url.trim()) {
      return;
    }

    // Validate URL only when user finishes typing (on blur)
    try {
      new URL(url);
      // URL is valid, type is already set in handleUrlChange
    } catch {
      toast.error('Please enter a valid URL');
      // Clear invalid URL
      onChange(null);
    }
  };

  const handleRemove = () => {
    if (value?.url && value.source !== 'url') {
      URL.revokeObjectURL(value.url);
    }
    if (videoPreview) {
      URL.revokeObjectURL(videoPreview);
    }
    onChange(null);
    setVideoPreview(null);
    if (activeTab === 'webcam') {
      stopWebcam();
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className={cn("space-y-4", className)}>
      <Label>Cover Media (Optional)</Label>
      
      <Tabs value={activeTab || 'upload'} onValueChange={(v) => setActiveTab(v as MediaSource)}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="upload" className="flex items-center gap-2">
            <Upload className="w-4 h-4" />
            Upload
          </TabsTrigger>
          <TabsTrigger value="url" className="flex items-center gap-2">
            <LinkIcon className="w-4 h-4" />
            URL
          </TabsTrigger>
          <TabsTrigger value="webcam" className="flex items-center gap-2">
            <Camera className="w-4 h-4" />
            Webcam
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upload" className="space-y-4 mt-4">
          <div
            ref={dropZoneRef}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={cn(
              "border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer",
              isDragOver
                ? "border-green-500 bg-green-50"
                : "border-slate-300 hover:border-slate-400 hover:bg-slate-50"
            )}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className={cn(
              "w-12 h-12 mx-auto mb-4 transition-colors",
              isDragOver ? "text-green-500" : "text-slate-400"
            )} />
            <p className={cn(
              "text-sm mb-2",
              isDragOver ? "text-green-700 font-medium" : "text-slate-600"
            )}>
              {isDragOver ? "Drop file here" : "Upload an image or MP4 video"}
            </p>
            <p className="text-xs text-slate-500 mb-4">
              Images: Max 10MB | Videos: Max 50MB (MP4 only)
            </p>
            <p className="text-xs text-slate-400 mb-4">
              Or click to browse files
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
            >
              <Upload className="w-4 h-4 mr-2" />
              Choose File
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/mp4"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
        </TabsContent>

        <TabsContent value="url" className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="media-url">Media URL</Label>
            <Input
              id="media-url"
              type="url"
              placeholder="https://example.com/image.jpg or https://example.com/video.mp4"
              value={value?.source === 'url' ? value.url || '' : ''}
              onChange={(e) => handleUrlChange(e.target.value)}
              onBlur={(e) => handleUrlBlur(e.target.value)}
            />
            <p className="text-xs text-slate-500">
              Enter a URL to an image or video (supports YouTube, Vimeo, or direct MP4 links)
            </p>
          </div>
        </TabsContent>

        <TabsContent value="webcam" className="space-y-4 mt-4">
          <div className="space-y-4">
            <div className="relative bg-slate-900 rounded-lg overflow-hidden aspect-video">
              {webcamStream ? (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className="w-full h-full object-cover"
                  />
                  {isRecording && (
                    <div className="absolute top-4 left-4 bg-red-600 text-white px-3 py-1 rounded-full text-sm font-medium flex items-center gap-2">
                      <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                      Recording {formatTime(recordingTime)}
                    </div>
                  )}
                </>
              ) : (
                <div className="flex items-center justify-center h-full text-slate-400">
                  <Camera className="w-16 h-16" />
                </div>
              )}
            </div>
            
            <div className="flex gap-2">
              {!isRecording ? (
                <Button
                  type="button"
                  onClick={startRecording}
                  disabled={!webcamStream}
                  className="flex-1"
                >
                  <Square className="w-4 h-4 mr-2" />
                  Start Recording
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={stopRecording}
                  variant="destructive"
                  className="flex-1"
                >
                  <Square className="w-4 h-4 mr-2" />
                  Stop Recording
                </Button>
              )}
            </div>

            {videoPreview && (
              <div className="space-y-2">
                <Label>Preview</Label>
                <video
                  src={videoPreview}
                  controls
                  className="w-full rounded-lg"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    URL.revokeObjectURL(videoPreview);
                    setVideoPreview(null);
                    onChange(null);
                  }}
                >
                  <X className="w-4 h-4 mr-2" />
                  Remove Recording
                </Button>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Preview */}
      {value && (
        <div className="space-y-2">
          <Label>Preview</Label>
          <div className="relative border rounded-lg overflow-hidden bg-slate-100">
            {value.type === 'image' ? (
              <img
                src={value.url}
                alt="Cover media"
                className="w-full h-auto max-h-64 object-contain"
              />
            ) : value.url ? (() => {
              // Check if it's a YouTube or Vimeo URL
              const youtubeEmbedUrl = getYouTubeEmbedUrl(value.url);
              const vimeoEmbedUrl = getVimeoEmbedUrl(value.url);
              
              // If it's YouTube or Vimeo, use iframe embed
              if (youtubeEmbedUrl || vimeoEmbedUrl) {
                return (
                  <div className="relative w-full" style={{ paddingBottom: '56.25%' }}>
                    <iframe
                      src={youtubeEmbedUrl || vimeoEmbedUrl || ''}
                      className="absolute top-0 left-0 w-full h-full"
                      frameBorder="0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen={false}
                      title="Video player"
                    />
                  </div>
                );
              }
              
              // For direct video files, use video element
              return (
                <video
                  src={value.url}
                  controls
                  className="w-full h-auto max-h-64"
                />
              );
            })() : null}
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="absolute top-2 right-2"
              onClick={handleRemove}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

