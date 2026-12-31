import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Logo from '../components/Logo.jsx';
import { createScene } from '../scene/startScene.js';

export default function StartPage() {
  const navigate = useNavigate();
  const svgRef = useRef(null);
  const sceneRef = useRef(null);

  useEffect(() => {
    const scene = createScene(svgRef.current);
    sceneRef.current = scene;
    scene.play();
    return () => scene.destroy();
  }, []);

  return (
    <main className="start">
      <svg
        ref={svgRef}
        className="start-scene"
        role="img"
        aria-label="Товари розлітаються в коробки трьох сімей"
      />
      <Logo />
      <div className="start-text">
        <h1>Кожній сім&apos;ї те, що їй справді потрібно</h1>
        <p>Облік заявок і чесний розподіл допомоги для гуманітарного штабу.</p>
        <div className="d-flex flex-wrap gap-2">
          <button type="button" className="btn btn-main" onClick={() => navigate('/home')}>Увійти</button>
          <button type="button" className="btn btn-ghost" onClick={() => sceneRef.current?.play()}>Ще раз</button>
        </div>
      </div>
    </main>
  );
}
