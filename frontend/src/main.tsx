import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import App from "@/App";
import { ApiMetaProvider } from "@/context/ApiMetaContext";
import { AuthProvider } from "@/context/AuthContext";
import { DateRangeProvider } from "@/context/DateRangeContext";
import "@/index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: true,
    },
  },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <DateRangeProvider>
          <ApiMetaProvider>
            <App />
          </ApiMetaProvider>
        </DateRangeProvider>
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
);
