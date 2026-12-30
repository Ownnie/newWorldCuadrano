# Cuadrano

Aplicación para importar pedidos, entregas y facturas en CSV, detectar diferencias de cantidades y documentar su resolución.

El repositorio es un workspace de npm. `@cuadrano/contracts` contiene las validaciones compartidas. El frontend y el backend validan por separado. Los modelos Prisma viven solo en el backend.

## Requisitos

- Node.js 22 o superior
- npm
- PostgreSQL

## Instalación

Desde la raíz:

```bash
npm install
npm run build --workspace=@cuadrano/contracts
```

Copia `cuadranoBackend/.env.example` a `cuadranoBackend/.env` y ajusta `DATABASE_URL`. Si el rol local no usa password, la URL puede ser `postgresql://usuario@localhost:5432/cuadrano?schema=public`.

Crea la base, aplica migraciones y, si quieres datos de consulta, carga la seed:

```bash
createdb cuadrano
npm exec --workspace=cuadrano-backend -- prisma migrate deploy
npm exec --workspace=cuadrano-backend -- prisma db seed
```

La seed crea la verificación `Seed de consulta` con casos abiertos, un caso cerrado y paginación. No hace falta para importar tus propios CSV.

## Ejecución

Backend:

```bash
npm run dev:api
```

Nest escucha en http://localhost:3000. El chequeo de salud es http://localhost:3000/api/health.

Frontend, en otra terminal:

```bash
npm run dev:web
```

Vite abre http://localhost:5173 y reenvía `/api` al backend.

## CSV de importación

Cada verificación usa tres archivos UTF-8:

| Campo multipart | Columnas |
| --- | --- |
| `pedidos` | `pedido_id,producto_id,cantidad` |
| `entregas` | `entrega_id,pedido_id,producto_id,cantidad` |
| `facturas` | `factura_id,pedido_id,producto_id,cantidad` |

La lectura usa `csv-parse`, que admite campos entre comillas. El encabezado debe coincidir exactamente. Los identificadores se recortan y distinguen mayúsculas. La cantidad es un entero positivo. En un mismo archivo, un pedido y un producto aparecen una sola vez. Un duplicado idéntico o incompatible rechaza el archivo. El límite es 1 MiB y 5000 filas de datos por archivo.

`POST /api/verifications` recibe `nombre`, los tres archivos y el encabezado `Idempotency-Key`. El mismo contenido con la misma clave devuelve la verificación existente. La misma clave con otro contenido responde 409. El formulario está en `/verifications/new`.

Los archivos de `origins/` son ficticios. `origins/README.md` describe el resultado esperado de cada caso.

## Pantallas

- `/verifications`: historial
- `/verifications/new`: importación
- `/verifications/:id`: bandeja de casos, con búsqueda, estado y paginación
- `/cases/:id`: detalle, cierre y reapertura

Cerrar un caso exige una explicación de al menos 10 caracteres. Reabrirla es opcional, con el mismo mínimo si se escribe. Cada cambio envía la `version` vigente. Si otro operador ganó la carrera, la API responde 409.

La búsqueda de la bandeja espera 300 ms y descarta respuestas viejas. El cierre y la reapertura se muestran al instante. Si el guardado falla, vuelve el estado anterior y se conserva la explicación.

## Demostración

1. Importa `origins/sent/entrega-parcial.csv`, `origins/received/entrega-parcial.csv` y `origins/invoices/entrega-parcial.csv`.
2. Abre el caso `PED-200` / `PROD-B`.
3. Ciérralo con una explicación.
4. Recarga: el caso sigue cerrado y el historial muestra `Creado` y `Cerrado`.
5. Para ver la reversión, abre un caso abierto y marca `Simular fallo al guardar`. Ese control solo existe en desarrollo. El cierre se muestra y luego vuelve a abierto, con la explicación intacta. Desmarca la casilla para reintentar sin volver a escribir.

## Modelo y reglas

Una verificación guarda el nombre, los tres archivos, las líneas importadas y los casos. Un caso existe cuando las cantidades de un pedido y un producto no cierran entre las tres fuentes. La ausencia de fuente se guarda como `null`, no como cero. Resolver un caso no modifica las líneas importadas.

La conciliación vive en `cuadranoBackend/src/reconciliation/reconcile.ts`. El frontend no recalcula motivos.

## Decisiones y limitaciones

- No hay autenticación. Las acciones quedan a nombre de `operador-demo`.
- Los nombres de carpetas del workspace son `cuadranoFrontend`, `cuadranoBackend` y `packages/contracts`.
- Las tablas conservan nombres en español.
- La importación de `acumulada` usa un archivo por fuente. El ejemplo partido en dos entregas sirve para revisar la regla a mano.
- El fallo de demostración no llama al servidor y solo aparece en desarrollo.

## Mejoras futuras

- Identidad real de operadores
- Importar varias entregas o facturas en una misma verificación
- Filtros adicionales y exportación

## Uso de IA

Este proyecto se construyó con asistencia de IA en Cursor. La IA propuso estructura, tickets, código y pruebas. Las decisiones de carpetas, reglas de CSV, modelo y revisión del resultado quedaron a cargo de Nico, que puede explicar y modificar el código principal.

## Pruebas

```bash
npm test
npm run lint
npm run build
npm run test:e2e --workspace=cuadrano-backend
npx playwright install chromium
npx playwright test
```

Las pruebas usan los CSV ficticios de `origins/` y no dependen de datos de clientes.

CI, en `.github/workflows/ci.yml`, instala desde cero, aplica migraciones y ejecuta lint, pruebas, e2e, Playwright y compilación.
