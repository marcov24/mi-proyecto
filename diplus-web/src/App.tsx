import Router from './Router'
import { SocketProvider } from './context/SocketContext'
import { AxiosProvider } from './context/AxiosContext';
import { ToastProvider } from './context/ToastContext';
import './App.css'
import { QueryClientProvider ,QueryClient} from "@tanstack/react-query";
// Context
import { GlobalDataProvider } from "./context/GlobalDataContext";
import { GlobalConfigProvider } from "./context/ConfigurationContext";

function App() {
  const queryClient = new QueryClient();

  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AxiosProvider>
          <SocketProvider>
            <GlobalDataProvider>
              <GlobalConfigProvider>
                <Router />
              </GlobalConfigProvider>
            </GlobalDataProvider>
          </SocketProvider>
        </AxiosProvider>
      </ToastProvider>
    </QueryClientProvider>
  )
}

export default App
