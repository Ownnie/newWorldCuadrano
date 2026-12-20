# Cuadrano

Aplicación para importar pedidos, entregas y facturas y revisar diferencias de cantidades.

Hoy hay dos proyectos independientes. Cada uno se instala y se ejecuta en su propia carpeta.

## Requisitos

- Node.js 22 o superior
- npm

## Backend

```bash
cd cuadrano-backend
npm install
npm run start:dev
```

Nest escucha en http://localhost:3000. El chequeo de salud es http://localhost:3000/api/health y responde `OK`.

## Frontend

En otra terminal:

```bash
cd cuadranoFrontend
npm install
npm run dev
```

Vite abre http://localhost:5173. Esa página llama a `/api/health`. Vite reenvía `/api` al backend en el puerto 3000. Con ambos procesos activos, la página muestra `API: OK`.

## Comprobaciones

```bash
cd cuadrano-backend
npm test
npm run lint

cd cuadranoFrontend
npm run lint
npm run build
```
