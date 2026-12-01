import { createRoot } from "react-dom/client";
import App from "./app/App";
import "./index.css";
import { watchForStaleBuild } from "./shell/staleBuild";

watchForStaleBuild();

createRoot(document.getElementById("root")!).render(<App />);
