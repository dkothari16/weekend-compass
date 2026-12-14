import { useState } from "react";
import { Dices } from "lucide-react";
import photos from "../data/photos.json";
import type { Place } from "../planner/planner";

export function DestinationCover({
  surprise,
  disabled,
}: {
  surprise: () => void;
  disabled: boolean;
}) {
  return (
    <section className="cover" aria-label="Find a weekend plan">
      <img
        className="friends"
        src="./weekend.webp"
        alt=""
        fetchPriority="high"
      />
      <div className="cover-copy">
        <h1>
          Where to
          <br />
          this <em>weekend?</em>
        </h1>
        <button
          className="surprise"
          type="button"
          disabled={disabled}
          onClick={surprise}
        >
          <Dices aria-hidden="true" size={21} /> Surprise me
        </button>
      </div>
    </section>
  );
}

export function StopImage({
  stop,
  thumbnail = false,
}: {
  stop: Place;
  thumbnail?: boolean;
}) {
  if (!Object.hasOwn(photos, stop.id)) return null;
  return (
    <img
      src={`./photos/${stop.id}-480.jpg`}
      srcSet={
        thumbnail
          ? undefined
          : `./photos/${stop.id}-480.jpg 480w, ./photos/${stop.id}.jpg 1440w`
      }
      sizes={
        thumbnail
          ? undefined
          : "(max-width: 599px) 100vw, (max-width: 919px) 50vw, 390px"
      }
      alt={thumbnail ? "" : stop.title + ", " + stop.city}
      loading={thumbnail ? "eager" : "lazy"}
    />
  );
}

export function StopPhotos({ stops }: { stops: Place[] }) {
  const [index, setIndex] = useState(0);
  const stop = stops[index] ?? stops[0];
  if (!Object.hasOwn(photos, stop.id))
    return <div className="legacy-photo">Saved demo outing</div>;
  if (stops.length === 1)
    return (
      <div className="stop-photo">
        <StopImage stop={stop} />
      </div>
    );
  const next = (index + 1) % stops.length;
  return (
    <button
      className="stop-photo"
      type="button"
      aria-label={`Showing ${stop.title}. Show photo of ${stops[next].title}`}
      onClick={() => setIndex(next)}
    >
      <StopImage key={stop.id} stop={stop} />
      <span className="dots" aria-hidden="true">
        {stops.map((place, i) => (
          <i key={place.id} className={i === index ? "current" : ""} />
        ))}
      </span>
    </button>
  );
}

export function PhotoCredits() {
  return (
    <details className="credits">
      <summary>Photo credits</summary>
      <p>
        Photos from Wikimedia Commons, resized and cropped for display. Food
        ideas are examples. The cover collage is AI-generated.
      </p>
      <ul>
        {Object.entries(photos).map(([id, photo]) => (
          <li key={id}>
            <a href={photo.source}>{photo.title.slice(5)}</a> · {photo.author} ·{" "}
            <a href={photo.url}>{photo.license}</a>
          </li>
        ))}
      </ul>
    </details>
  );
}
