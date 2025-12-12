import { useEffect, useState } from 'react';
import '../styles/Spelling.css';

export default function StarBurst({ trigger, position = { top: '50%', left: '50%' } }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (trigger) {
      setShow(true);
      const timer = setTimeout(() => {
        setShow(false);
      }, 1000); // Animation lasts 1 second
      return () => clearTimeout(timer);
    }
  }, [trigger]);

  if (!show) return null;

  return (
    <div className="star-burst-container" style={position}>
      {[...Array(12)].map((_, i) => (
        <div
          key={i}
          className="star-burst-star"
          style={{
            '--angle': (i * 30) + 'deg'
          }}
        >
          ⭐
        </div>
      ))}
    </div>
  );
}
