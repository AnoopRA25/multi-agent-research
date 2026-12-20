const paths = {
  home: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  history: "M3 5v5h5 M3 10a9 9 0 1 1 2 8 M12 7v5l3 2",
  arrow: "M4 12h16m-7-7 7 7-7 7",
  file: "M5 3h9l5 5v13H5z M14 3v6h5 M9 13h6 M9 17h4",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6",
  plus: "M12 4v16M4 12h16",
  spark: "M10 4Q10 13 2 13Q10 13 10 22Q10 13 18 13Q10 13 10 4 M19 2v6M16 5h6",
  up: "M5 19 19 5M6 5h13v13",
  back: "M20 12H4l7-7M4 12l7 7",
};
export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
export function Logo() {
  return (
    <svg width="33" height="33" viewBox="0 0 40 40" aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => (
        <path
          key={i}
          fill="#ef233c"
          transform={`rotate(${30 * i} 20 20)`}
          d="M18 1h5l-1 13-4 1z"
        />
      ))}
    </svg>
  );
}
