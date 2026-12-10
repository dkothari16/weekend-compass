import { useEffect, useRef } from "react";

// Small printed-postcard landscapes, drawn locally so the demo works offline.
export function Art({ scene }: { scene: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const c = canvas.getContext("2d");
    if (!c) return;
    const g = c;
    const hero = scene === "panorama",
      green = scene === "Outdoors",
      cafe = scene === "Food";
    const w = hero ? 740 : 340,
      h = hero ? 250 : 200;
    canvas.width = w * 2;
    canvas.height = h * 2;
    g.scale(2, 2);
    let seed = 27;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const rect = (
      x: number,
      y: number,
      width: number,
      height: number,
      color: string,
    ) => {
      g.fillStyle = color;
      g.fillRect(x, y, width, height);
    };
    const circle = (x: number, y: number, r: number, color: string) => {
      g.fillStyle = color;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    };
    const poly = (pts: number[][], color: string) => {
      g.fillStyle = color;
      g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath();
      g.fill();
    };
    const hill = (
      y: number,
      amplitude: number,
      phase: number,
      color: string,
    ) => {
      const pts = Array.from({ length: w + 1 }, (_, x) => [
        x,
        y +
          amplitude *
            (Math.sin(x / 83 + phase) + 0.34 * Math.sin(x / 25 + phase)),
      ]);
      poly([...pts, [w, h], [0, h]], color);
    };
    const tree = (x: number, y: number, size: number) => {
      rect(x - 1, y - size, 3, size, "#344b39");
      poly(
        [
          [x, y - size * 1.8],
          [x - size * 0.45, y - size * 0.45],
          [x + size * 0.45, y - size * 0.45],
        ],
        "#456749",
      );
      poly(
        [
          [x, y - size * 1.8],
          [x, y - size * 0.45],
          [x - size * 0.45, y - size * 0.45],
        ],
        "#65825a",
      );
    };
    rect(
      0,
      0,
      w,
      h,
      hero ? "#e7e8cd" : green ? "#e2e6c4" : cafe ? "#f0dec4" : "#efdbad",
    );
    circle(w * 0.73, h * 0.28, hero ? 41 : 25, green ? "#d3bd72" : "#e9ae64");
    hill(h * 0.55, 18, 1, "#b4c3a1");
    hill(h * 0.68, 20, 4, "#91aa88");
    hill(h * 0.81, 19, 3, "#6f906e");
    if (hero || scene === "Heritage") {
      const fort = (x: number, y: number, s: number) => {
        g.save();
        g.translate(x, y);
        g.scale(s, s);
        rect(0, -42, 182, 54, "#b77548");
        for (let i = 0; i < 19; i++) rect(i * 10, -48, 5, 10, "#aa6b42");
        for (const tx of [0, 145]) {
          rect(tx, -54, 37, 67, "#c18958");
          rect(tx + 24, -54, 13, 67, "#ad744e");
          rect(tx - 2, -57, 41, 6, "#955f41");
          for (let i = 0; i < 5; i++) rect(tx + i * 8, -62, 5, 7, "#bf8153");
          for (const dx of [8, 23]) rect(tx + dx, -37, 3, 8, "#754e38");
        }
        rect(64, -68, 54, 80, "#d2a16a");
        rect(62, -72, 58, 5, "#87583c");
        rect(67, -91, 48, 19, "#c18c5d");
        poly(
          [
            [62, -90],
            [91, -109],
            [120, -90],
          ],
          "#986243",
        );
        for (const dx of [72, 85, 99]) rect(dx, -86, 7, 13, "#77563e");
        circle(91, -24, 15, "#654e37");
        rect(76, -24, 30, 36, "#654e37");
        g.restore();
      };
      fort(hero ? 298 : 50, hero ? 178 : 155, hero ? 1.1 : 1.2);
    }
    if (cafe) {
      rect(53, 79, 223, 107, "#c49168");
      rect(68, 110, 67, 76, "#6a5942");
      rect(151, 112, 102, 48, "#536d5b");
      rect(46, 73, 236, 8, "#956546");
      for (let i = 0; i < 12; i++)
        poly(
          [
            [52 + i * 18, 90],
            [70 + i * 18, 90],
            [77 + i * 18, 109],
            [59 + i * 18, 109],
          ],
          i % 2 ? "#b46d4c" : "#f1d6aa",
        );
      rect(143, 159, 117, 6, "#eee0bd");
    }
    hill(h * 0.96, 12, 1, "#557651");
    if (green) {
      poly(
        [
          [20, h],
          [100, 160],
          [198, 138],
          [142, 134],
          [210, 123],
          [228, 125],
          [179, 135],
          [226, 140],
          [154, 165],
          [103, h],
        ],
        "#b9cfc0",
      );
    }
    for (let i = 0; i < (hero ? 48 : 18); i++) {
      const x = rand() * w;
      if ((hero || !green) && x > w * 0.13 && x < w * 0.8) continue;
      tree(x, h - 5 - rand() * 13, 12 + rand() * 25);
    }
    for (let i = 0; i < w * h * 0.16; i++)
      rect(
        rand() * w,
        rand() * h,
        1,
        1,
        rand() > 0.5 ? "#ffffff22" : "#222b2014",
      );
  }, [scene]);
  return (
    <canvas
      ref={ref}
      className={"art " + (scene === "panorama" ? "panorama" : "")}
      aria-hidden="true"
    />
  );
}
