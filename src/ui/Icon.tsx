const paths = {
  moon: "M20 14A8.6 8.6 0 0 1 10 4a9 9 0 1 0 10 10Z",
  sun: "M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2",
  tree: "m12 2-6 8h3l-5 7h7v5h2v-5h7l-5-7h3z",
  cafe: "M3 7h13v7a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6V7Zm13 1h2a3 3 0 1 1 0 6h-2M6 3v1m4-1v1M2 22h16",
  arch: "M3 21V8l9-5 9 5v13h-6v-6a3 3 0 0 0-6 0v6H3Z",
  compass:
    "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM16 7l-2.7 6.3L7 17l3.4-6.6L16 7Z",
  save: "M6 4h12v17l-6-4-6 4V4Z",
  pin: "M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0ZM12 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v5l3 2",
  route: "M4 6h12a3 3 0 0 1 0 6H8a3 3 0 0 0 0 6h12",
  sliders: "M3 7h5m5 0h8M3 17h10m5 0h3M8 4v6m5 4v6",
  wallet: "M3 6h17v13H3V6Zm0 0 13-3v3m0 5h5v4h-5z",
};
export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
