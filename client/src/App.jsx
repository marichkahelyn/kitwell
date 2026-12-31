import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import StartPage from './pages/StartPage.jsx';
import HomePage from './pages/HomePage.jsx';
import SoonPage from './pages/SoonPage.jsx';
import { menu } from './menu.js';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<StartPage />} />
      <Route element={<Layout />}>
        <Route path="/home" element={<HomePage />} />
        {menu.filter((item) => item.soon).map((item) => (
          <Route key={item.path} path={item.path} element={<SoonPage title={item.title} text={item.soon} />} />
        ))}
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
