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

export default Counter;

export const mount = (element: HTMLElement): (() => void) => {
  const root = createRoot(element);
  root.render(<Counter />);
  return () => {
    root.unmount();
  };
};
