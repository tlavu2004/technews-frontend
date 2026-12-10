# React + Vite

## TechNews API

Start the backend, then run `npm ci` and `npm run dev`. The default local API URL is `http://localhost:3000/api/v1`.

If you override `VITE_API_BASE_URL`, use the full v1 URL and restart Vite. Set the deployment URL before building the frontend. Deploy the frontend and backend together because the previous `/api` routes return HTTP 404.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh
