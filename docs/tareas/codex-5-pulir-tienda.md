# C5 · Pulir la tienda de agentes y la venta en /admin

**A cargo:** Codex · **Rama:** `feat/codex-pulir-tienda` desde `feat/pagos-agentes` · **PR hacia:** `feat/pagos-agentes`

Claude probó en el navegador la compra completa con la pasarela simulada:
- comprar, aprobar, ver la suscripción, el consumo y el historial;
- cancelar y volver a renovar;
- el modo oscuro, sin problemas de contraste;
- la sección «Venta de agentes» de `/admin`.

Todo funciona. Quedan estos detalles de presentación, **solo en el frontend**. No toque `bva-backend/`.

## Tienda en `/panel` → Agentes de IA

1. **Prueba gratuita:** hoy son 15 filas con un botón «Probar gratis» cada una, y empujan el catálogo muy abajo. Cámbielo por un selector de agente y un solo botón «Probar gratis», en una tarjeta compacta.
2. **Paquetes:** los agentes incluidos salen como un párrafo separado por barras. Muéstrelos como una lista, uno por línea, con su nombre y «N ejecuciones al mes».
3. **Números:** use separador de miles en las ejecuciones («2 000», no «2000»), con el mismo formato de `es-CR` que el resto del sitio.
4. **Historial de compras:** muestra el código interno (`rrhh`). Use el nombre del producto o de sus agentes, que ya vienen en `order.agents`.
5. **Mis agentes:** el nombre del agente aparece dos veces, una como título y otra en la línea de estado. Déjelo una sola vez.
6. **Pago de prueba:** después de aprobar o rechazar, quite `?pago=<id>` de la dirección sin recargar (con `navigate`, manteniendo `tab=agentes`). Si no, al recargar vuelve a salir el recuadro.
7. **Recuadro de compra:** aparece al final del catálogo, lejos de la tarjeta tocada. Al elegir un producto, desplace la vista hasta el recuadro (`scrollIntoView` con desplazamiento suave) y lleve el foco a la casilla de aceptación.

## `/admin` → Venta de agentes

8. **Precios:** las filas quedan desalineadas porque cada campo se acomoda solo. Muéstrelo como una tabla, con columnas Producto, Precio sin IVA, Ejecuciones incluidas, Activo y Guardar. En celular basta con desplazamiento horizontal.

## Reglas

- Las de `AGENTS.md`: tokens del tema, textos en `es.ts`, componentes de menos de 150 líneas y la lógica en hooks.
- Revise el modo claro y el oscuro.
- Agregue o ajuste pruebas de Vitest donde cambie la lógica (formato de números y limpieza de `?pago`).
- Al terminar, tache C5 en `docs/tareas/README.md`.
