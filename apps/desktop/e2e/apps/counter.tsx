import { useState } from 'react';
import { createRoot } from 'react-dom/client';

const Counter = () => {
  const [count, setCount] = useState(0);
  return (
    <button
      type="button"
      onClick={() => {
        setCount(count + 1);
      }}
    >
      Count {count}
    </button>
  );
};

export const mount = (element: HTMLElement): void => {
  createRoot(element).render(<Counter />);
};
