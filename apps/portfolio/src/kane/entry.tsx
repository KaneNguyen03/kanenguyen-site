import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './fonts';
import { KaneHome } from './KaneHome';

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <KaneHome />
    </StrictMode>,
);
