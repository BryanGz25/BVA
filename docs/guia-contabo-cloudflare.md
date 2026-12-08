# Guía: Contabo + Cloudflare (puesta en marcha)

Cómo quedó publicado BVA el 7 de diciembre de 2026, con la arquitectura de `docs/despliegue.md`:

```
Visitante → Cloudflare (DNS + HTTPS)
  ├─ bvabusinessolution.com, www  → Cloudflare Pages (sitio Angular)
  ├─ api.bvabusinessolution.com   → VPS Contabo → Caddy → API (127.0.0.1:4000) → MySQL
  └─ n8n.bvabusinessolution.com   → VPS Contabo → Caddy → n8n (127.0.0.1:5678)
```

La guía sirve para repetir el proceso en otro servidor o con otro dominio: cambie `bvabusinessolution.com` por el dominio que corresponda.

> La IP del VPS no se escribe en el repositorio. Está en el panel de Contabo y en el registro `api` de Cloudflare.
> Con el proxy de Cloudflare activo, esa IP queda oculta para los visitantes.

---

## 1. Servicios contratados

| Servicio | Proveedor | Plan | Costo |
|---|---|---|---|
| Servidor (API, MySQL, n8n, respaldos) | **Contabo** | Cloud VPS 6: 6 vCPU, 12 GB RAM, 200 GB SSD, Ubuntu 24.04, región **St. Louis (US Central)** | US$11/mes |
| Dominio `bvabusinessolution.com` | **Hostinger** | Registro anual | ~US$7 el primer año |
| DNS, HTTPS, sitio web | **Cloudflare** | Free (DNS, SSL, Pages) | US$0 |

**Por qué Contabo.** La primera opción era un VPS-2 de OVHcloud US (8 GB, US$10/mes). El 7 de diciembre de 2026, la
página de OVHcloud no tenía inventario en EE. UU., aunque su API decía que sí. Contabo da más memoria por un precio
parecido. A cambio, su soporte es más lento y el rendimiento puede variar entre servidores.

**Respaldos.** El respaldo automático de Contabo es opcional y cuesta aparte. No se contrató: el contenedor `backup`
del proyecto respalda MySQL cada día. Aun así, hay que copiar los volúmenes `mysql-backups` y `files-data` **fuera del
VPS** (paso 4 de `docs/despliegue.md`).

## 2. Llave SSH

En PowerShell, en la PC de quien administra el servidor:

```powershell
ssh-keygen -t ed25519 -C "bva-vps"
Get-Content $env:USERPROFILE\.ssh\id_ed25519.pub
```

La línea que empieza con `ssh-ed25519` es la **llave pública**: es la única que se pega en paneles y servidores. El
archivo `id_ed25519` (sin `.pub`) es privado. No se comparte ni se sube al repositorio.

En Windows, use el `ssh` de Windows (`C:\Windows\System32\OpenSSH\ssh.exe`), no el de Git Bash: es el que usa el
agente de llaves de Windows.

## 3. Instalar el VPS con la llave (panel de Contabo)

Contabo entrega el VPS con usuario `root` y la contraseña que se eligió al comprar. Lo más seguro es **reinstalarlo con
la llave** desde el panel, antes de instalar nada:

1. https://my.contabo.com → **VPS** → menú **⋮** del servidor → **Reinstall**.
2. Pestaña **Advanced/Custom Image Installation** (la pestaña *Standard* solo permite contraseña).
3. **Standard Image:** Ubuntu 24.04 (LTS).
4. Active **Enable Root User**. Sin esto, el usuario por defecto es `admin`.
5. **Public SSH-Key for User Root** → *Enter an SSH-Key just for this installation* → pegue la llave pública → **Create**.
6. La contraseña de root puede quedar vacía: se entra con la llave.
7. **Install**. **Borra todo el disco**, así que hágalo solo con el servidor vacío. Tarda de 5 a 15 minutos.

Compruebe desde PowerShell que entra **sin contraseña**:

```powershell
ssh-keygen -R <IP-del-VPS>      # la reinstalación cambia la huella del servidor
ssh root@<IP-del-VPS>
```

## 4. Preparar el servidor

El repositorio es privado, así que el script se copia desde la PC:

```powershell
scp deploy/setup-vps.sh root@<IP-del-VPS>:/root/
ssh root@<IP-del-VPS> "bash /root/setup-vps.sh bva main"
```

La primera vez, el script instala todo y se detiene mostrando una **llave de despliegue** (solo lectura). La agrega el
**dueño del repositorio**, porque se necesita permiso de administrador: **BryanGz25/BVA → Settings → Deploy keys → Add
deploy key**, sin marcar *Allow write access*. Después se corre otra vez y clona el código en `/opt/bva`.

Al terminar quedan: el usuario `bva`, que entra solo con llave; `root` y las contraseñas desactivados; UFW (22/80/443);
fail2ban; 2 GB de swap; actualizaciones de seguridad automáticas; Docker y Caddy. Desde ahí se entra con
`ssh bva@<IP-del-VPS>`.

## 5. Dominio en Cloudflare

1. En https://dash.cloudflare.com → **Add a domain** → `bvabusinessolution.com` → plan **Free**. Cloudflare importa los
   registros que tenía el registrador.
2. Cloudflare asigna **dos nameservers** (`xxxx.ns.cloudflare.com`).
3. En Hostinger: **Dominios → bvabusinessolution.com → DNS / Nameservers → Cambiar nameservers**. Pegue los dos de
   Cloudflare y **Guardar**. En este caso propagó en minutos (Hostinger avisa que puede tardar hasta 24 h).
4. En **DNS → Records**, agregue:

| Tipo | Nombre | Contenido | Proxy |
|---|---|---|---|
| A | `api` | IP del VPS | Nube naranja (Proxied) |
| A | `n8n` | IP del VPS | Nube naranja (Proxied) |

El dominio raíz y `www` no se crean a mano: los reemplaza Cloudflare Pages al conectar el dominio (sección 7).

5. **SSL/TLS → Overview → Configure → Full (Strict) → Save.** Revise que diga *Full (strict)* y no solo *Full*. **Nunca
   use Flexible.**

El certificado de Cloudflare (*Edge Certificates*) queda en *Pending Validation* unos minutos después de activar el
dominio. Mientras tanto, entrar desde fuera da un error de SSL. Se resuelve solo.

## 6. Variables, HTTPS y despliegue en el VPS

Como usuario `bva`:

```bash
cd /opt/bva
bash deploy/generar-env.sh bvabusinessolution.com bvabusinessolutions@gmail.com
sudo cp deploy/Caddyfile.example /etc/caddy/Caddyfile
sudo mkdir -p /etc/systemd/system/caddy.service.d
printf '[Service]\nEnvironment=BVA_DOMAIN=bvabusinessolution.com\n' | sudo tee /etc/systemd/system/caddy.service.d/bva.conf
sudo systemctl daemon-reload && sudo systemctl restart caddy
bash deploy/desplegar.sh
```

- `generar-env.sh` crea `deploy/.env` con secretos nuevos y lista lo que falta llenar a mano (SMTP, DeepSeek, WAHA).
  **Guarde una copia del `.env` en un gestor de contraseñas:** sin `N8N_ENCRYPTION_KEY` no se recuperan las
  credenciales de n8n.
- Reinicie Caddy **después** de que el DNS apunte al VPS, para que obtenga los certificados al primer intento. Con la
  nube naranja funcionó sin pasar a nube gris (`journalctl -u caddy` debe decir *certificate obtained successfully*).
- Si cambia el dominio en `.env`, recree los contenedores: `docker compose --env-file deploy/.env up -d api n8n`.

### Superadministrador

La contraseña no debe quedar en el historial de la terminal ni pasar por un chat. Ejecute en una terminal propia, con un
script que la pide sin mostrarla:

```bash
read -rp "Correo: " correo; read -rp "Nombre: " nombre; read -rsp "Contraseña (12+): " ADMIN_PASSWORD; echo
ADMIN_PASSWORD="$ADMIN_PASSWORD" docker compose --env-file deploy/.env exec -T -e ADMIN_PASSWORD \
  api node dist/scripts/admin.js create "$correo" "$nombre"; unset ADMIN_PASSWORD
```

Luego entre en `https://bvabusinessolution.com/admin`.

## 7. Sitio en Cloudflare Pages

### 7.1 Conectar el repositorio

Cloudflare solo muestra los repositorios de las cuentas de GitHub que la persona conectada **administra**. Como
`BVA` está en la cuenta personal de Bryan, **Bryan** tuvo que instalar la app:
https://github.com/apps/cloudflare-workers-and-pages → **Install** → cuenta **BryanGz25** → *Only select repositories*
→ **BVA**. Después, en Cloudflare, aparece `BryanGz25` en el selector de cuentas.

**Workers & Pages → Create application → Pages → Import an existing Git repository** → `BryanGz25/BVA` → **Begin
setup**. **Llene todos los campos antes de presionar Enter.** El formulario publica con *Save and Deploy*, y con los
campos vacíos sube los archivos del repositorio tal cual.

| Campo | Valor |
|---|---|
| Project name | `bva` (Cloudflare asignó `bva-8b7.pages.dev`) |
| Production branch | `main` |
| Framework preset | None |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory → Path | `bva-frontend` |

### 7.2 Variables (Settings → Variables and secrets)

| Variable | Valor |
|---|---|
| `NODE_VERSION` | `24` |
| `VITE_SITE_URL` | `https://bvabusinessolution.com` |
| `VITE_API_URL` | `https://api.bvabusinessolution.com/api` |
| `VITE_CONTACT_EMAIL` | `bvabusinessolutions@gmail.com` |
| `VITE_CONTACT_WHATSAPP` | solo dígitos, con 506 |
| `VITE_LEGAL_COMPANY` | razón social |
| `VITE_LEGAL_ID` | cédula jurídica o física |
| `VITE_LEGAL_ADDRESS` | cantón y provincia (el sitio agrega «, Costa Rica») |
| `VITE_LEGAL_HOSTING` | `Cloudflare, Inc. (sitio web) y Contabo GmbH (servidor de aplicaciones y base de datos, Estados Unidos)` |
| `VITE_TENANT_SLUG` | `bva` |

- Con `VITE_SITE_URL` en https, **el build falla a propósito** si falta WhatsApp o un dato legal, para que el sitio no
  salga con «[RAZÓN SOCIAL]».
- *Import .env* acepta varias variables a la vez, pero descarta los valores con comas o paréntesis. Esos se agregan con
  **Add**.
- Las variables se aplican **al construir**. Después de cambiarlas: **Deployments → ⋯ → Retry deployment**.
- Si un build falla al clonar (`RPC failed; curl 92`), es un corte entre Cloudflare y GitHub: reintente.

### 7.3 Dominio

**Custom domains → Set up a custom domain** → `bvabusinessolution.com` → **Activate domain**. Repita con
`www.bvabusinessolution.com`. Cloudflare reemplaza los registros que venían de Hostinger y el sitio responde en
minutos.

### 7.4 Vistas previas

Cada rama distinta de `main` genera una vista previa en `*.bva-8b7.pages.dev`. En esas vistas el login no funciona
porque no están en `CORS_ORIGIN`. Sirven para revisar el sitio público.

## 8. Comprobaciones

```bash
curl https://api.bvabusinessolution.com/api/health/ready        # {"status":"ok","database":"ok"}
curl -I https://bvabusinessolution.com                          # 200
curl -i -X OPTIONS https://api.bvabusinessolution.com/api/auth/login \
  -H 'Origin: https://bvabusinessolution.com' -H 'Access-Control-Request-Method: POST'
# access-control-allow-origin: https://bvabusinessolution.com
```

Desde internet, los puertos 3306 (MySQL), 4000 (API) y 5678 (n8n) deben estar **cerrados**: solo se llega por Caddy.

## 9. Pendientes después de publicar

- Llenar en `deploy/.env` la llave de DeepSeek (`AGENTS_LLM_API_KEY`) y el SMTP de Gmail, y recrear la API.
- Registrar el webhook de ONVO Pay en `https://api.bvabusinessolution.com` (ver `docs/pagos.md`).
- Ajustar el registro SPF del dominio si se envía correo con él. El SPF que Cloudflare importó es el de Hostinger.
- Programar la copia de `mysql-backups` y `files-data` fuera del VPS.

## 10. Costos

| Concepto | Mensual | Anual |
|---|---|---|
| Contabo Cloud VPS 6 | 11,00 | 132,00 |
| Dominio `.com` en Hostinger (precio del primer año; la renovación suele costar más) | ~0,58 | ~7,00 |
| Cloudflare (DNS, HTTPS, Pages) | 0 | 0 |
| **Total** | **~11,58** | **~139,00** |

Más el 13 % de IVA si el banco lo cobra sobre servicios digitales. Además, los costos por uso: DeepSeek por cada
ejecución de un agente, y ONVO Pay por cada cobro.
