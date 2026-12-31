import { useEffect } from "react";
import { RouterProvider } from "react-router-dom";
import { router } from "@/routes/router";
import { useTheme } from "@/hooks/useTheme";

export default function App() {
  // Applique le thème (light/dark/system) et tient "globe_chat_theme" à jour.
  useTheme();

  useEffect(() => {
    window.history.scrollRestoration = "manual";
  }, []);

  return <RouterProvider router={router} />;
}
