import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { KaneHome } from './KaneHome';

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <KaneHome />
    </StrictMode>,
);
