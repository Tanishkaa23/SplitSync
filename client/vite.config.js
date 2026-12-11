import {defineConfig, loadEnv} from "vite";

export default defineConfig(({mode}) => {
    const env = loadEnv(mode, process.cwd());
    const proxy = {
        "/api": {
            target: process.env.VITE_API_TARGET || env.VITE_API_TARGET || "http://localhost:5000",
            changeOrigin: true
        }
    };

    return {
        server: {port: 5173, strictPort: true, proxy},
        preview: {port: 4173, strictPort: true, proxy}
    };
});
