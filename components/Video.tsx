'use client';
import { useEffect, useRef, useState } from 'react';
import type { Video as VideoType } from '@/lib/content/types';

type Props = { video: VideoType; image: string; name: string };

/** Shows a local picture, and contacts YouTube only after a click. */
export function Video({ video, image, name }: Props) {
  const [playing, setPlaying] = useState(false);
  const player = useRef<HTMLIFrameElement>(null);
  // The button is gone once the video opens, so the keyboard moves on to the player.
  useEffect(() => player.current?.focus(), [playing]);
  if (playing) {
    return (
      <div className="media">
        <iframe
          ref={player}
          src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1`}
          title={video.title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    );
  }
  return (
    <button
      className="media video"
      aria-label={`${video.label}: ${name}`}
      data-event="video_play"
      data-item={name}
      onClick={() => setPlaying(true)}
    >
      <img src={image} alt="" loading="lazy" />
      <span className="play">{video.label}</span>
    </button>
  );
}
