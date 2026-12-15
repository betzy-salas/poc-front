# POC - Nuevo Core Cuentas (front)

Front para armar y enviar peticiones a los flujos del core de cuentas
(Apertura, Transferencia, Cargo, Abono, Consulta de Saldos y Consulta de Movimientos).
La petición y la respuesta se muestran lado a lado.

Stack: React + Vite + TypeScript.

## Requisitos

- Node.js 20 o superior (incluye npm)
- Git

Los comandos son los mismos en macOS, Linux y Windows.

## Primera vez en una máquina

```bash
git clone https://github.com/betzy-salas/poc-front.git
cd poc-front
npm install
npm run dev
```

La aplicación queda en http://localhost:5180. Para detenerla: `Ctrl+C`.

## Actualizar una máquina que ya tiene el repo

```bash
git pull
npm install
npm run dev
```

Repite `npm install` después de cada `git pull`, por si cambiaron las dependencias.

## Si algo no levanta

- **`Port 5180 is already in use`**: el puerto es fijo y otro programa (o una ejecución
  anterior) ya lo ocupa. Ciérralo, o cambia `port` en `diseno-a/vite.config.ts`.
- **La página no carga**: usa `http://localhost:5180`, no `http://127.0.0.1:5180`.

## Compilar

```bash
npm run build    # verifica tipos y genera diseno-a/dist
```

## Estructura

```
diseno-a/     La aplicación: disposición de la pantalla (src/App.tsx, src/app.css)
shared/       Encabezado y menú, formulario de petición, vista de respuesta,
              envío HTTP y estilos base
prototipo/    Imágenes de los prototipos de referencia
dev-proxy.mts Proxy de desarrollo (ver más abajo)
```

## Cómo funciona «Enviar»

- Mientras la URL tenga marcadores como `[HOST]`, se devuelve una respuesta simulada,
  marcada con la etiqueta «Datos de ejemplo».
- Con una URL real, la petición se envía con el método, headers y body indicados.
- Cada flujo del menú conserva su propia petición y su última respuesta mientras la página
  esté abierta (no se guarda al recargar).
- El título «Respuesta» y el recuadro del body cambian de color según el resultado:
  verde con 2xx, y magenta con fondo rosado con 4xx, 5xx o si no hay conexión.

## Proxy para evitar CORS

Con `npm run dev`, las peticiones no salen directo del navegador al servicio: pasan por un
proxy incluido en el servidor de Vite (`dev-proxy.mts`), que las reenvía desde Node. Así el
servicio no necesita tener CORS habilitado, y en el campo URL se escribe la dirección real
del servicio, sin cambios.

A tener en cuenta:

- El servicio debe ser alcanzable desde la máquina donde corre `npm run dev` (red, VPN).
- Si el proxy no logra conectar, el panel de respuesta muestra el motivo
  (por ejemplo `ECONNREFUSED` si el servicio está caído).
- El proxy solo existe en desarrollo. Si se publica el resultado de `npm run build` en un
  servidor estático, las llamadas vuelven a salir directo del navegador y el servicio sí
  necesitará CORS.
