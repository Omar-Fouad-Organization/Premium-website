import './portal/entryProof';
import './visitorTickets/access';
import './lib/legacyRoutes';
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './fonts.css'
import './index.css'
import './expo-public.css'
import setupNetworkErrorHandler from './utils/networkErrorHandler'

// Initialize network error handler to suppress external service errors
setupNetworkErrorHandler();

createRoot(document.getElementById("root")!).render(<App />);
