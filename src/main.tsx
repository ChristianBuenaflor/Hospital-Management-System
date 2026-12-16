import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import AppRoutes from "./routes/AppRoutes";
const root = document.getElementById("root") as HTMLElement;
import { BrowserRouter as Sheeeesh } from "react-router-dom";
import { Toaster } from "sonner";
import './index.css'
createRoot(root).render(
    <StrictMode>
        <Sheeeesh basename="/">
            <AppRoutes />
            <Toaster position="top-right" />
        </Sheeeesh>
    </StrictMode>
);
