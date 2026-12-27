/** Teams are told apart by shape and name, not only by colour. */
const shapes = [
  <circle key="circle" cx="12" cy="12" r="8.5" />,
  <path key="triangle" d="M12 3.5 21 19.5H3Z" />,
  <rect key="square" x="4" y="4" width="16" height="16" rx="1.5" />,
  <path key="diamond" d="m12 2 9 10-9 10-9-10Z" />,
  <path key="hexagon" d="m7 3.5h10l5 8.5-5 8.5H7L2 12Z" />,
  <path
    key="star"
    d="m12 2 3 6.6 7.2.8-5.4 4.8 1.6 7.1L12 17.6l-6.4 3.7 1.6-7.1L1.8 9.4 9 8.6Z"
  />,
];

export function TeamShape({ index }: { readonly index: number }) {
  return (
    <svg className="ep-shape" viewBox="0 0 24 24" aria-hidden="true">
      {shapes[index % shapes.length]}
    </svg>
  );
}
