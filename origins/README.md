# Orígenes de prueba

Archivos ficticios para los tres CSV de una verificación. El mismo nombre de archivo, en las tres carpetas, forma un caso. `acumulada` es la excepción: las entregas están partidas en dos archivos.

| Carpeta | Fuente | Columnas |
| --- | --- | --- |
| `sent` | Pedidos | `pedido_id,producto_id,cantidad` |
| `received` | Entregas | `entrega_id,pedido_id,producto_id,cantidad` |
| `invoices` | Facturas | `factura_id,pedido_id,producto_id,cantidad` |

## Reglas

- La cantidad es un entero positivo. Cero, negativos y decimales son inválidos.
- Los IDs no quedan vacíos. Se recortan espacios al inicio y al final. `PED-600` y `ped-600` son distintos.
- En un mismo archivo, un producto aparece una sola vez por pedido. Un pedido sí puede tener varias entregas y varias facturas, en filas o archivos distintos, si el producto no se repite dentro del mismo archivo.
- Una fila inválida rechaza el archivo completo. No se importa el resto.
- **Ausencia de fuente:** el pedido y el producto no están en una de las tres fuentes. No es lo mismo que cantidad cero.
- **Duplicado idéntico:** el mismo pedido y producto repetidos en el archivo, con la misma cantidad. Rechaza el archivo.
- **Duplicado incompatible:** el mismo pedido y producto repetidos en el archivo, con cantidades distintas. Rechaza el archivo.
- Si las cantidades no cierran, el resultado es un caso para revisión. No es un error confirmado ni un archivo inválido.

## Casos

| Archivos | Resultado esperado |
| --- | --- |
| `igualdad.csv` en las tres carpetas | Pedido `PED-100` con `PROD-A` (10) y `PROD-B` (3) en las tres fuentes. No hay caso. |
| `entrega-parcial.csv` en las tres carpetas | Pedido 10, entregado 4, facturado 10. Revisión por entrega parcial. |
| `cantidad-distinta.csv` en las tres carpetas | Pedido 8, entregado 8, facturado 12. Revisión por cantidad distinta. |
| `ausencia-entrega.csv` en `sent` e `invoices` | Pedido y factura de 5. No hay archivo de entrega. Revisión por fuente ausente. |
| `acumulada.csv` más `received/acumulada-1.csv` y `received/acumulada-2.csv` | Entregas de 6 y 4. Sumadas coinciden con el pedido y la factura (10). No hay caso. |
| `mayusculas.csv` en las tres carpetas | `PED-600` / `PROD-F`, `ped-600` / `PROD-F` y `PED-600` / `prod-f` no son el mismo par. Revisión por IDs distintos. |
| `espacios.csv` en las tres carpetas | Los IDs traen espacios. Después de recortarlos, los tres coinciden en 2. No hay caso. |
| `invalido-cantidad.csv` | `sent` trae una cantidad 0, `received` una negativa y `invoices` un decimal. Cada archivo se rechaza entero. |
| `sent/duplicado-identico.csv` | `PED-900` / `PROD-J` repetido con cantidad 5. Se rechaza el archivo. |
| `received/duplicado-incompatible.csv` | `PED-901` / `PROD-K` con cantidades 5 y 9. Se rechaza el archivo. |
| `invoices/invalido-id.csv` | `pedido_id` vacío. Se rechaza el archivo. |
