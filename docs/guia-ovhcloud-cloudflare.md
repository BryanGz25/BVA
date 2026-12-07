# Guía: OVHcloud + Cloudflare (puesta en marcha)

Guía práctica para publicar BVA con la arquitectura de `docs/despliegue.md` ("Arquitectura elegida"):

```
Visitante → Cloudflare (DNS + HTTPS)
  ├─ bva.cr      → Cloudflare Pages (sitio React)
  ├─ api.bva.cr  → VPS OVHcloud → Caddy → API (127.0.0.1:4000) → MySQL
  └─ n8n.bva.cr  → VPS OVHcloud → Caddy → n8n (127.0.0.1:5678)
```

`bva.cr` es un ejemplo: el dominio todavía no se ha comprado. Cambie `bva.cr` por el dominio real en todos los pasos.
Datos revisados el 3 de diciembre de 2026. Lo que no se pudo confirmar dice **por confirmar**.

---

## 1. Qué cuenta de OVHcloud usar

**Use OVHcloud US (`us.ovhcloud.com`).** Es la única cuenta que permite contratar VPS en centros de datos de EE. UU.

- La cuenta global (`ovhcloud.com`, filial "WE", cobra en USD) **no ofrece** los centros de datos de EE. UU. En su catálogo público de VPS solo aparecen Canadá (BHS), Europa, Singapur, Sídney y Mumbai (YNM). No incluye `US-EAST-VA` ni `US-WEST-OR`.
  Fuente: `https://ca.api.ovh.com/1.0/order/catalog/public/vps?ovhSubsidiary=WE`
- La página de VPS en EE. UU. del sitio global remite a crear una cuenta en `us.ovhcloud.com`:
  https://www.ovhcloud.com/asia/vps/vps-usa/
- El personal de OVHcloud confirmó en su foro, en mayo de 2026, que los servicios en centros de datos de EE. UU. "no pueden pedirse desde cuentas OVHcloud EU o CA". En junio de 2026 confirmó, tras consultar con su equipo legal, que se permite tener una cuenta EU y otra US con los mismos datos:
  https://community.ovhcloud.com/t/non-us-customer-using-ovhcloud-us-portal-for-vps-locations-policy-clarification-needed/53206
- **Costa Rica sí puede facturarse con la filial US.** El archivo oficial de países de OVHcloud asigna a Costa Rica (`CR`) tres opciones de facturación: WE y WS (Canadá, USD) y **US (`https://us.ovhcloud.com/`, USD)**:
  https://www.ovhcloud.com/residential-countries/residential-countries.json
- Contrato: lo firma con **OVH US LLC**, que es una entidad estadounidense:
  https://us.ovhcloud.com/legal/terms-of-service/

> Si por alguna razón la cuenta US no aprueba el pedido, la alternativa más cercana con la cuenta global es **Beauharnois, Canadá (BHS)**, al mismo precio. Para eso habría que revisar la latencia y el texto de `VITE_LEGAL_HOSTING`.

## 2. Precio del VPS (confirmado)

Precios tomados del catálogo público de la API de OVHcloud US (filial `US`, moneda USD, `taxRate: 0`):
`https://api.us.ovhcloud.com/1.0/order/catalog/public/vps?ovhSubsidiary=US`
Planes `vps-2027-model1` y `vps-2027-model2`, centros de datos `US-EAST-VA` (Vint Hill, Virginia) y `US-WEST-OR` (Hillsboro, Oregón).

| Modelo | Recursos | Sin compromiso | Compromiso 6 meses | Compromiso 12 meses | Instalación |
|---|---|---|---|---|---|
| **VPS-2** | 4 vCores, 8 GB RAM, 75 GB NVMe, 1 Gbps | **US$10,00/mes** | US$9,50/mes | US$8,50/mes | US$0 |
| VPS-1 | 2 vCores, 4 GB RAM, 40 GB NVMe, 500 Mbps | US$5,35/mes | US$5,08/mes | US$4,54/mes | US$0 |

- La página comercial dice "Starting at $8.50/month" para el VPS-2 y "$4.54" para el VPS-1. **Esos montos son con compromiso de 12 meses.** Mes a mes, sin compromiso, el VPS-2 cuesta US$10,00:
  https://us.ovhcloud.com/vps/compare/
- Tráfico ilimitado y Ubuntu 24.04 disponible en los dos centros de datos de EE. UU., según el catálogo.
- Las condiciones del servicio describen el VPS como alquilado "on a monthly basis":
  https://us.ovhcloud.com/legal/service-specific-terms/
- Para un proyecto de curso conviene **pedirlo sin compromiso** (US$10/mes): se puede dar de baja cuando termine la entrega. Con el compromiso de 12 meses se ahorran US$18 al año, pero queda atado un año. **Por confirmar:** si el compromiso se paga por adelantado o mes a mes. El catálogo lo llama `upfront12`, pero lo factura como "12 months fees" a US$8,50 por mes.

### Opciones del pedido

Según el mismo catálogo, para el VPS-2:

| Opción | Precio | ¿Contratarla? |
|---|---|---|
| Sistema Linux | US$0 | Sí: Ubuntu 24.04 |
| Respaldo automático **Standard** | US$0,60/mes | El catálogo lo marca como familia obligatoria. La página dice "incluido". **Por confirmar en el carrito.** |
| Respaldo automático **Premium** (7 días) | US$2,20/mes | No hace falta: el proyecto ya respalda MySQL y archivos (ver más abajo) |
| Snapshot | US$0,60/mes (VPS-1: US$0,40) | Opcional. Útil antes de un cambio grande. |
| Windows, cPanel, Plesk, disco adicional | US$9,60 a varios cientos | **No** |

Sobre los respaldos:
- El respaldo diario de OVH copia **solo el disco del sistema** y se guarda **en el mismo centro de datos**, según la página de producto:
  https://us.ovhcloud.com/vps/
- Por eso sigue haciendo falta el paso 4 de `docs/despliegue.md`: copiar los volúmenes `mysql-backups` y `files-data` **fuera del VPS**.
- Un snapshot conviene sacarlo justo antes de actualizaciones grandes. Se puede borrar después.

### Medios de pago y verificación

- Según la página de soporte de OVHcloud US, se aceptan tarjetas **Visa, MasterCard y American Express**, además de **PayPal**:
  https://support.us.ovhcloud.com/hc/en-us/articles/115001824230
  No se pudo abrir directamente (403); el dato viene del extracto del buscador.
- Al registrar la tarjeta se hace un cargo temporal de verificación. La tarjeta debe tener **3D Secure** activo y haber hecho al menos un pago antes:
  https://docs.ovhcloud.com/en/guides/account-and-service-management/managing-billing-payments-and-services/faq-billing
- **Tarjeta emitida en Costa Rica:** no se encontró ninguna regla que la excluya, pero **está por confirmar**. Use una tarjeta con compras internacionales y 3D Secure habilitados. Si la rechaza, pruebe con PayPal.
- **Verificación de identidad:** OVHcloud puede dejar el pedido "en validación" y pedir documentos. El pedido se cancela si no se envían en unas 48 h:
  https://support.us.ovhcloud.com/hc/en-us/articles/29332308749587
  En el foro hay casos de pedidos de VPS retenidos varios días:
  https://community.ovhcloud.com/t/order-177027041-in-awaiting-documents-status-for-11-days/11440
  **Compre el VPS al menos una semana antes de la entrega** y tenga a mano una cédula o pasaporte escaneado.
- **Impuestos:** el catálogo US indica `taxRate: 0`. Aparte de eso, el banco de Costa Rica cobra 13 % de IVA a los servicios digitales que estén en la lista de Hacienda (lista actualizada con la resolución MH-DGT-OF-0592-2026, de septiembre de 2026):
  https://www.baccredomatic.com/es-cr/nuestra-empresa/noticia/cobro-del-13-del-iva-servicios-o-plataformas-digitales
  **Por confirmar si OVHcloud está en esa lista.** Revise el estado de cuenta después del primer cobro.

## 3. Contratar el VPS paso a paso

**Lo hace el equipo, en un navegador. Costo: US$10/mes (más US$0,60 si el respaldo Standard se cobra).**

### 3.1 Generar la llave SSH en Windows

En PowerShell, en la PC de quien administrará el servidor. El cliente OpenSSH ya viene en Windows 10 y 11:
https://learn.microsoft.com/en-us/windows-server/administration/openssh/openssh_keymanagement

```powershell
ssh-keygen -t ed25519 -C "bva-vps"
# Enter para aceptar la ruta (C:\Users\<usted>\.ssh\id_ed25519) y ponga una frase de paso.
Get-Content $env:USERPROFILE\.ssh\id_ed25519.pub
```

Copie la línea completa que empieza con `ssh-ed25519`. Esa es la **llave pública**, la única que se pega en paneles y servidores. El archivo `id_ed25519`, sin `.pub`, es privado: no se comparte ni se sube al repositorio.

### 3.2 Crear la cuenta y guardar la llave

1. Entre a https://us.ovhcloud.com y cree la cuenta. Escoja **Costa Rica** como país y use datos reales: deben coincidir con el medio de pago y con los documentos, si se los piden.
2. Agregue el medio de pago en el Panel de control, sección de facturación y pagos.
3. Guarde la llave pública en el panel, en la sección de llaves SSH. Los nombres exactos del menú pueden variar:
   https://support.us.ovhcloud.com/hc/en-us/articles/43353206257939-How-to-store-public-authentication-keys-in-the-OVHcloud-Control-Panel

### 3.3 Hacer el pedido

1. Vaya a https://us.ovhcloud.com/vps/ y elija **VPS-2**.
2. Elija la **localización**: Vint Hill (Virginia, `US-EAST-VA`) o Hillsboro (Oregón, `US-WEST-OR`). Virginia queda geográficamente más cerca de Costa Rica.
   El catálogo también ofrece VPS-2 en *Local Zones* (por ejemplo Miami) al mismo precio, pero con limitaciones. Se decidió no usarlas.
3. Elija el sistema operativo **Ubuntu 24.04**, sin panel (sin cPanel ni Plesk).
4. Elija el periodo **sin compromiso** (mensual).
5. Llave SSH: si el pedido ofrece elegir una llave, elija la del paso 3.2. **Por confirmar** si el pedido de VPS lo permite. Si no, la llave se agrega después (paso 3.4).
6. Opciones: no contrate ninguna de pago, salvo la de respaldo si el carrito la exige.
7. Revise el total, acepte las condiciones y pague.

### 3.4 Encontrar la IP y entrar

1. Llega un correo de entrega con la **IPv4**, el usuario y un enlace seguro a una contraseña temporal. La IP también aparece en el panel, en la sección de VPS, al abrir el servidor:
   https://docs.ovhcloud.com/en/guides/bare-metal-cloud/virtual-private-servers/starting-with-a-vps
2. En Ubuntu el usuario es **`ubuntu`**. Desde PowerShell:

   ```powershell
   ssh ubuntu@<IP-del-VPS>
   ```

   Si entró con la contraseña temporal, el sistema pide cambiarla y cierra la sesión. Vuelva a entrar con la nueva.
3. Si la llave no quedó instalada en el pedido, cópiela desde Windows:

   ```powershell
   Get-Content $env:USERPROFILE\.ssh\id_ed25519.pub | ssh ubuntu@<IP-del-VPS> "mkdir -p ~/.ssh && chmod 700 ~/.ssh && cat >> ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys"
   ```

   Salga y compruebe que `ssh ubuntu@<IP-del-VPS>` entra **sin pedir la contraseña del servidor**. Esto es necesario porque `deploy/setup-vps.sh` desactiva el acceso por contraseña cuando encuentra una llave válida.

## 4. Dominio

| Opción | Dónde | Precio | Notas |
|---|---|---|---|
| `.cr` | NIC Costa Rica (https://www.dominios.cr) | **US$70 + IVA** | Para `.cr` y `.co.cr` no exige presencia física en Costa Rica. |
| `.cr` de 3 caracteres (p. ej. **`bva.cr`**) | NIC Costa Rica | **US$80 + IVA** (tarifa *premium*) | `bva` tiene 3 letras: le toca esta tarifa. |
| `.co.cr` (p. ej. `bva.co.cr`) | NIC Costa Rica | US$25 + IVA | Más barato, pero menos memorable. |
| `.com` | Cloudflare Registrar | ~US$10,46/año | A precio de costo, sin margen. **No vende `.cr`**. |

Fuentes:
- Tarifas de NIC: https://nic.cr/administracion-de-dominios/
- Preguntas frecuentes de NIC (requisitos, pagos, servidores DNS): https://nic.cr/faqs-dominios/
- NIC acepta tarjeta de crédito o débito (Visa, MasterCard, AmEx, JCB, Diners), transferencia o depósito SINPE y PayPal. Por las preguntas frecuentes, el precio parece **anual**; **por confirmar** en `https://nic.cr/tarifas/`, que muestra la tabla como imagen.
- Cloudflare Registrar vende "at or below what registries and ICANN charge us": https://www.cloudflare.com/products/registrar/
  El precio de US$10,46 del `.com` viene de un sitio no oficial (https://cfdomainpricing.com/); confírmelo en el panel antes de pagar.
- `.cr` no aparece en la lista de dominios de Cloudflare: https://www.cloudflare.com/tld-policies/
- Un dominio comprado en Cloudflare Registrar usa obligatoriamente los DNS de Cloudflare: https://developers.cloudflare.com/registrar/faq/
  Para este proyecto eso no es un problema.

**Recomendación:** un `.cr` da más confianza en Costa Rica. Si el presupuesto manda, `.com` en Cloudflare es lo más barato y lo más simple: queda en Cloudflare desde el inicio y no hay que cambiar los DNS. Antes de pagar, verifique en NIC que `bva.cr` esté disponible.

### Pasar los DNS de un `.cr` a Cloudflare

**Lo hace el equipo, en un navegador. Costo: US$0 (plan Free de Cloudflare).**

1. En https://dash.cloudflare.com agregue el dominio (*Add a domain*) y elija el plan **Free**:
   https://developers.cloudflare.com/dns/zone-setups/full-setup/setup/
2. Cloudflare muestra **dos nameservers** (del tipo `xxxx.ns.cloudflare.com`). Anótelos.
3. En https://www.dominios.cr entre al **Panel de Control**, seleccione el dominio y vaya a **"Servidores DNS"**. Reemplace los servidores por los dos de Cloudflare. NIC pide al menos dos (https://nic.cr/faqs-dominios/).
4. Espere a que Cloudflare marque el dominio como **Active**. Puede tardar desde minutos hasta horas, y Cloudflare envía un correo.

## 5. Cloudflare: DNS y HTTPS

**Lo hace el equipo, en un navegador. Costo: US$0.**

### 5.1 Registros

En **DNS → Records**:

| Tipo | Nombre | Contenido | Proxy |
|---|---|---|---|
| A | `api` | IP del VPS | Nube naranja (Proxied) |
| A | `n8n` | IP del VPS | Nube naranja (Proxied) |

El dominio raíz (`@`) y `www` **no se crean a mano**: Cloudflare Pages los crea al conectar el dominio (sección 6).

**Primera emisión del certificado.** Caddy pide un certificado de Let's Encrypt para `api` y `n8n`, y la validación debe llegar al VPS por el puerto 80 a través de Cloudflare. Hay reportes de que la redirección a HTTPS de Cloudflare estorba esa validación:
https://community.letsencrypt.org/t/fyi-for-github-pages-or-vercel-netlify-with-cloudflare/231054

Si `journalctl -u caddy` muestra errores de emisión:
1. Ponga los dos registros en **nube gris** (*DNS only*).
2. Reinicie Caddy (`sudo systemctl restart caddy`) y espere a que salga el certificado.
3. Vuelva a la **nube naranja**.

Las instrucciones de `deploy/Caddyfile.example` dicen lo mismo. **Por confirmar:** que la renovación automática, cada ~60 días, funcione con la nube naranja. Revise `journalctl -u caddy` después del primer mes.

### 5.2 SSL/TLS

1. En **SSL/TLS → Overview**, elija **Full (strict)**. Cloudflare exige entonces que el VPS presente un certificado válido y público para el nombre (el de Caddy lo es) en el puerto 443:
   https://developers.cloudflare.com/ssl/origin-configuration/ssl-modes/full-strict/
   **Nunca use "Flexible"**: el tramo Cloudflare → VPS iría sin cifrar y aparecen bucles de redirección.
2. En **SSL/TLS → Edge Certificates**, active:
   - **Always Use HTTPS**: https://developers.cloudflare.com/ssl/edge-certificates/additional-options/always-use-https/
   - **Minimum TLS Version: TLS 1.2**.
   - **Automatic HTTPS Rewrites**.
3. **HSTS en Cloudflare: déjelo apagado.** El sitio ya envía `Strict-Transport-Security` desde `bva-frontend/public/_headers`.
4. Tiempo límite: con la nube naranja, Cloudflare corta una petición si el servidor tarda más de 100 s en responder (error 524):
   https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-5xx-errors/error-524/
   La API ya lo tiene en cuenta: una ejecución de un agente de IA dura como máximo `AGENTS_RUN_DEADLINE_MS` (90 s por
   defecto). Si se pasa, termina en error y la ejecución se devuelve al cupo. No suba ese valor por encima de 95 000.

## 6. Cloudflare Pages (sitio React)

**Lo hace el equipo, en un navegador. Costo: US$0.** El plan Free incluye 500 builds al mes, 20 minutos por build y 20 000 archivos:
https://developers.cloudflare.com/pages/platform/limits/

Cloudflare sugiere ahora *Workers Builds* para proyectos nuevos. Pages con Git sigue funcionando, y este repositorio ya trae `_headers` y `_redirects` para Pages.

### 6.1 Crear el proyecto

Pasos según https://developers.cloudflare.com/pages/get-started/git-integration/:

1. **Workers & Pages** → **Create application** → enlace para continuar a **Pages** → **Import an existing Git repository**.
2. Elija **GitHub**, autorice a Cloudflare y seleccione el repositorio **`BryanGz25/BVA`**. Si el repositorio es de otra persona, ella debe autorizar la app de Cloudflare o darles acceso.
3. **Begin setup** y complete los campos:

| Campo | Valor |
|---|---|
| Project name | `bva` (define la dirección `bva.pages.dev`) |
| Production branch | `main` |
| Framework preset | React (Vite), o ninguno |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory (advanced) → Path | `bva-frontend` |

### 6.2 Variables de entorno de producción

Puede ponerlas en el mismo formulario, en *Environment variables*, o después en **Settings → Variables and Secrets**. Nombres según `bva-frontend/.env.example`:

| Variable | Valor de ejemplo | Nota |
|---|---|---|
| `NODE_VERSION` | `22` | La imagen v3 ya trae Node 22, pero así queda fijo ([fuente](https://developers.cloudflare.com/pages/configuration/build-image/)) |
| `VITE_SITE_URL` | `https://bva.cr` | **Obligatoria**, sin barra final |
| `VITE_API_URL` | `https://api.bva.cr/api` | Sin ella, el login pide `/api` a Pages y falla |
| `VITE_CONTACT_EMAIL` | `bvabusinessolutions@gmail.com` | |
| `VITE_CONTACT_WHATSAPP` | `506XXXXXXXX` | **Obligatoria**, solo dígitos |
| `VITE_LEGAL_COMPANY` | razón social | **Obligatoria** |
| `VITE_LEGAL_ID` | cédula jurídica o física | **Obligatoria** |
| `VITE_LEGAL_ADDRESS` | dirección | **Obligatoria** |
| `VITE_LEGAL_HOSTING` | p. ej. `OVHcloud (OVH US LLC), Virginia, Estados Unidos` | **Obligatoria**. Ajuste la ciudad si elige Oregón. |
| `VITE_BOOKING_URL` | enlace https de Calendly o Cal.com | Opcional |
| `VITE_ANALYTICS_PROVIDER` / `VITE_ANALYTICS_ID` | `plausible` o `ga4` | Opcional |

- Con `VITE_SITE_URL` en https, **el build falla si falta una obligatoria**. Así se detecta a tiempo.
- No ponga secretos: todo `VITE_*` llega al navegador.
- Las variables se aplican **al construir**. Si cambia una, vuelva a desplegar (**Deployments → Retry deployment**).
- El build agrega solo `https://api.bva.cr` al `connect-src` de la CSP.

### 6.3 Dominio propio

Pasos según https://developers.cloudflare.com/pages/configuration/custom-domains/:

1. En el proyecto: **Custom domains → Set up a custom domain**. Escriba `bva.cr` y luego **Continue**. Como el dominio ya está en Cloudflare, el registro se crea solo.
2. Repita con `www.bva.cr`. Opcionalmente, redirija `www` al dominio raíz con una **Redirect Rule**. Las dos direcciones ya están en `CORS_ORIGIN`.

### 6.4 Vistas previas

Cada rama distinta de `main` genera una vista previa en `*.bva.pages.dev`. **En esas vistas el login no funciona**: no están en `CORS_ORIGIN` de la API. Sirven solo para revisar el sitio público.

## 7. Orden completo de puesta en marcha

| # | Paso | Quién / dónde | Costo |
|---|---|---|---|
| 1 | Generar la llave SSH (`ssh-keygen -t ed25519`) | Equipo, PowerShell en Windows | US$0 |
| 2 | Crear la cuenta en **us.ovhcloud.com**, agregar el medio de pago y guardar la llave pública | Equipo, navegador | US$0 (cargo temporal de verificación) |
| 3 | Pedir el **VPS-2**: Vint Hill o Hillsboro, Ubuntu 24.04, sin compromiso. Esperar la validación. | Equipo, navegador | US$10/mes (+US$0,60 respaldo, por confirmar) |
| 4 | Comprar el dominio: `.cr` en NIC o `.com` en Cloudflare | Equipo, navegador | `.cr` US$79,10–90,40/año · `.com` ~US$10,46/año |
| 5 | Agregar el dominio a Cloudflare (Free) y, si es `.cr`, cambiar los DNS en NIC. Esperar el estado *Active*. | Equipo, navegador | US$0 |
| 6 | Crear los registros A `api` y `n8n` → IP del VPS. SSL/TLS en **Full (strict)** y ajustes de la sección 5.2. | Equipo, navegador | US$0 |
| 7 | Entrar al VPS (`ssh ubuntu@IP`) y dejar la llave instalada (sección 3.4) | Equipo, PowerShell → VPS | US$0 |
| 8 | Copiar y correr **`deploy/setup-vps.sh`**. Agregar la *deploy key* en GitHub (`BryanGz25/BVA` → Settings → Deploy keys, solo lectura) y correrlo otra vez. | En el VPS + GitHub | US$0 |
| 9 | Generar el `.env`: `cd /opt/bva && bash deploy/generar-env.sh bva.cr equipo@bva.cr`. Llenar a mano lo que el script indique (SMTP, IA…). | En el VPS | US$0 |
| 10 | Instalar el Caddyfile según **`deploy/Caddyfile.example`** y reiniciar Caddy. Revisar `journalctl -u caddy` (sección 5.1). | En el VPS | US$0 |
| 11 | Desplegar: `cd /opt/bva && bash deploy/desplegar.sh` | En el VPS | US$0 |
| 12 | Crear el proyecto de **Cloudflare Pages** con sus variables y conectar `bva.cr` y `www.bva.cr` | Equipo, navegador | US$0 |
| 13 | Probar `https://api.bva.cr/api/health/ready`, `https://bva.cr` y `https://n8n.bva.cr` | Equipo, navegador | US$0 |
| 14 | Crear el superadmin con el comando que imprime `setup-vps.sh` (`node dist/scripts/admin.js create …`, ver `docs/despliegue.md`). Luego probar el login en `https://bva.cr`. | En el VPS | US$0 |
| 15 | Programar la copia de `mysql-backups` y `files-data` **fuera del VPS** | En el VPS | Según el destino (por definir) |

Haga los pasos 2 y 3 primero: la validación del pedido puede tardar días. Los pasos 4 a 6 pueden hacerse mientras tanto.

## 8. Costos estimados

Precios en USD. VPS-2 sin compromiso, según el catálogo oficial de OVHcloud US.

| Concepto | Mensual | Anual |
|---|---|---|
| VPS-2 OVHcloud US (sin compromiso) | 10,00 | 120,00 |
| Respaldo automático Standard (**por confirmar** si se cobra) | 0,60 | 7,20 |
| IVA 13 % sobre el VPS cobrado por el banco (**por confirmar** si OVHcloud está en la lista de Hacienda) | 1,30–1,38 | 15,60–16,54 |
| Cloudflare (DNS, HTTPS, Pages en plan Free) | 0 | 0 |
| **Dominio, opción A:** `bva.cr` (premium 3 caracteres, US$80 + 13 % IVA) | ~7,53 | **90,40** |
| **Dominio, opción B:** `.cr` normal (US$70 + 13 % IVA) | ~6,59 | 79,10 |
| **Dominio, opción C:** `.com` en Cloudflare Registrar (precio no oficial; IVA por confirmar) | ~0,87 | ~10,46 |

Totales aproximados:

| Escenario | Mensual | Anual |
|---|---|---|
| VPS-2 + `.com`, sin IVA ni respaldo cobrado (mínimo) | ~10,87 | ~130,46 |
| VPS-2 + respaldo + IVA + `.com` | ~12,85 | ~154,20 |
| VPS-2 + `bva.cr`, sin IVA ni respaldo cobrado | ~17,53 | ~210,40 |
| VPS-2 + respaldo + IVA + `bva.cr` (máximo) | ~19,51 | ~234,14 |

Con compromiso de 12 meses, el VPS-2 baja a US$8,50/mes (US$102/año). Con un VPS-1 (4 GB), a US$5,35/mes sin compromiso, aunque 4 GB queda justo para MySQL, la API y n8n juntos.
