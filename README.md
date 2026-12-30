# Cuadrano

Aplicación para importar pedidos, entregas y facturas y revisar diferencias de cantidades.

El repositorio es un workspace de npm. La instalación y el archivo de bloqueo están en la raíz. `@cuadrano/contracts` contiene las validaciones compartidas por el frontend y el backend.

## Requisitos

- Node.js 22 o superior
- npm

## Instalación

Desde la raíz:

```bash
npm install
npm run build --workspace=@cuadrano/contracts
```

Esa compilación genera `packages/contracts/dist`. Frontend y backend importan el paquete como `@cuadrano/contracts`.

## Backend

```bash
npm run start:dev --workspace=cuadrano-backend
```

Nest escucha en http://localhost:3000. El chequeo de salud es http://localhost:3000/api/health y responde `OK`.

## Frontend

En otra terminal, desde la raíz:

```bash
npm run dev --workspace=cuadranofrontend
```

Vite abre http://localhost:5173. Esa página llama a `/api/health`. Vite reenvía `/api` al backend en el puerto 3000. Con ambos procesos activos, la página muestra `API: OK`.

## CSV de importación

Cada verificación usa tres archivos UTF-8:

| Campo multipart | Columnas |
| --- | --- |
| `pedidos` | `pedido_id,producto_id,cantidad` |
| `entregas` | `entrega_id,pedido_id,producto_id,cantidad` |
| `facturas` | `factura_id,pedido_id,producto_id,cantidad` |

La lectura usa `csv-parse`, que admite campos entre comillas. El encabezado debe coincidir exactamente. Los identificadores se recortan y distinguen mayúsculas. La cantidad es un entero positivo. En un mismo archivo, un pedido y un producto aparecen una sola vez. Un duplicado idéntico o incompatible rechaza el archivo. El límite es 1 MiB y 5000 filas de datos por archivo.

`POST /api/verifications` recibe `nombre`, los tres archivos y el encabezado `Idempotency-Key`. El mismo contenido con la misma clave devuelve la verificación existente. La misma clave con otro contenido responde 409. El formulario está en `/verifications/new`.

## Comprobaciones

```bash
npm test --workspace=cuadrano-backend
npm run lint --workspace=cuadrano-backend
npm run lint --workspace=cuadranofrontend
npm run build --workspace=cuadranofrontend
```
