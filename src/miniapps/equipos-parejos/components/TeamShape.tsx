import { shapes } from '../shapes';

export function TeamShape({ index }: { readonly index: number }) {
  return (
    <svg className="ep-shape" viewBox="0 0 24 24" aria-hidden="true">
      <path d={shapes[index % shapes.length]} />
    </svg>
  );
}
