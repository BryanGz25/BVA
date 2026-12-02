# C1 · Detalles de las pruebas en el navegador

**A cargo:** Codex · **Rama:** `fix/codex-detalles-qa` desde `feat/unificar-paneles` · **PR hacia:** `feat/unificar-paneles` (o `develop` si ya entró el PR #4)

Origen: sección 7 de `docs/auditoria/Auditoria_paginas_y_paneles.md`, «Pendiente u observado». Son cinco arreglos pequeños e independientes; haga un commit por cada uno.

## 1. Mensaje propio para el error 429 (demasiadas peticiones)

**Problema:** cuando la API responde 429 (límite de 600 peticiones cada 15 min por IP), `/admin` y `/panel` muestran «Revise su conexión», que confunde.

**Hacer:**
- En el manejo de errores HTTP del frontend (`services/httpClient.ts` y donde se arma el mensaje), distinguir el 429.
- Mostrar «Hizo muchas acciones seguidas. Espere un minuto e inténtelo de nuevo.» (el texto va en `es.ts`).

**Prueba:** unitaria del caso 429.

## 2. CSV con valores legibles

**Problema:** las exportaciones del CRM sacan valores internos (`web`, `in_route`, `paid`) y fechas ISO (`2026-12-01T06:12:00.000Z`).

**Hacer:**
- En `bva-backend/src/utils/csv.ts`, escribir las fechas como `dd/mm/aaaa hh:mm`, hora de Costa Rica (UTC-6).
- En cada `CsvColumn` de los controladores que exportan (busque `sendCsv`), traducir los estados y orígenes con un mapa en español.
- `csvCell` debe seguir protegiendo contra fórmulas.

**Prueba:** del formato de fecha y de una traducción.

## 3. Confirmar antes de cancelar una suscripción

**Problema:** en `/admin` → Suscripciones, «Cancelar» actúa de inmediato.

**Hacer:**
- Pedir confirmación en línea, sin `window.confirm`: el patrón de «¿Seguro?» con Sí/No que ya usa `AdminDeletions.tsx`.
- Archivo: `components/admin/LiveSubscriptions.tsx` y su hook.

## 4. Calculadora de ahorro con valores fuera de rango

**Problema:** `SavingsCalculator` limita el cálculo, pero deja escrito en el campo un valor fuera de rango (999 horas, costo negativo).

**Hacer:** al salir del campo (`blur`), ajustar el valor al rango permitido en `hooks/useSavingsCalculator.ts`.

**Prueba:** unitaria del ajuste.

## 5. Bitácora con acciones legibles

**Problema:** `/admin` → Bitácora y Resumen muestran códigos como `tenant.update` o `auth.login.success`.

**Hacer:**
- Agregar en `es.ts` un mapa `auditActions` (código → «Inició sesión», «Editó la empresa», etc.) y usarlo en `LiveAudit.tsx` y `LiveOverview.tsx`.
- Si un código no tiene nombre, mostrar el código tal cual.
- El filtro por acción sigue usando el código.

**Prueba:** unitaria de la función que traduce.

## No tocar

Archivos de agentes y pagos (ver el tablero). No cambie el diseño de los paneles.
