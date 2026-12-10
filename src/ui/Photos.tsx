import { useState } from "react";
import photos from "../data/photos.json";
import type { Place } from "../planner/planner";
import { Icon } from "./Icon";

const widths = {
  vaishali: 1440,
  "saras-baug": 1440,
  goodluck: 1440,
  "lal-mahal": 1440,
  "peshwe-park": 1440,
  "shaniwar-wada": 1440,
};
type PhotoId = keyof typeof photos;
const imagePath = (id: string) => "./photos/" + id + ".jpg";
const featured = [
  { id: "lal-mahal", name: "Lal Mahal" },
  { id: "saras-baug", name: "Saras Baug" },
  { id: "goodluck", name: "Café Goodluck" },
];

export function DestinationCover() {
  const [index, setIndex] = useState(0);
  const place = featured[index];
  return (
    <section className="cover" aria-label="Explore Pune">
      <div className="cover-copy">
        <span className="cover-location">
          <Icon name="pin" /> Pune, Maharashtra
        </span>
        <h1>
          A weekend <br />
          in <em>Pune.</em>
        </h1>
        <p>
          Palace courtyards, garden walks and cafés on FC Road. Pick an outing
          that fits your day.
        </p>
      </div>
      <figure className="cover-photo">
        <img
          key={place.id}
          src={imagePath(place.id)}
          srcSet={`./photos/${place.id}-480.jpg 480w, ${imagePath(place.id)} ${widths[place.id as PhotoId]}w`}
          sizes="(max-width: 500px) 100vw, (max-width: 1232px) 54vw, 650px"
          alt={place.name + ", Pune"}
          fetchPriority="high"
        />
        <figcaption>
          <span aria-live="polite">
            <small>Featured place</small>
            <strong>{place.name}</strong>
          </span>
          <button
            type="button"
            aria-label="Show next featured place"
            onClick={() => setIndex((index + 1) % featured.length)}
          >
            ›
          </button>
        </figcaption>
      </figure>
    </section>
  );
}

export function StopPhotos({
  stops,
  theme,
}: {
  stops: Place[];
  theme: string;
}) {
  const [index, setIndex] = useState(0);
  const stop = stops[index] ?? stops[0];
  if (!Object.hasOwn(photos, stop.id))
    return <div className="legacy-photo">Saved demo outing</div>;
  return (
    <figure className="stop-photo">
      <img
        src={imagePath(stop.id)}
        srcSet={`./photos/${stop.id}-480.jpg 480w, ${imagePath(stop.id)} ${widths[stop.id as PhotoId]}w`}
        sizes="(max-width: 600px) 100vw, (max-width: 940px) 50vw, 390px"
        alt={stop.title + ", Pune"}
        loading="lazy"
      />
      <span className="photo-theme">{theme}</span>
      <figcaption>
        <span aria-live="polite">{stop.title}</span>
        {stops.length > 1 && (
          <button
            type="button"
            aria-label={
              "Show photo of " + stops[(index + 1) % stops.length].title
            }
            onClick={() => setIndex((index + 1) % stops.length)}
          >
            {index + 1} / {stops.length}　›
          </button>
        )}
      </figcaption>
    </figure>
  );
}

export function PhotoCredits() {
  return (
    <details className="credits">
      <summary>Photo credits</summary>
      <p>
        Photographs from Wikimedia Commons, resized and displayed with crops.
      </p>
      <ul>
        {(Object.keys(photos) as PhotoId[]).map((id) => {
          const photo = photos[id];
          return (
            <li key={id}>
              <a href={photo.source}>{photo.title.slice(5)}</a> · {photo.author}{" "}
              · <a href={photo.url}>{photo.license}</a>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
