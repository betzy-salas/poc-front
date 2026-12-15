# POC - Nuevo Core Cuentas (front)

Dos prototipos de front para armar y enviar peticiones a los flujos del core de cuentas
(Apertura, Transferencia, Cargo, Abono, Consulta de Saldos y Consulta de Movimientos).

| Diseño | Carpeta | URL | Descripción |
|---|---|---|---|
| A | `diseno-a` | http://localhost:5180 | Petición y respuesta lado a lado |
| B | `diseno-b` | http://localhost:5181 | Dos pasos: 1 Petición → 2 Respuesta |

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

`npm install` se ejecuta una sola vez desde la raíz e instala las dependencias de ambos
proyectos. Con `npm run dev` quedan arriba los dos:

- Diseño A: http://localhost:5180
- Diseño B: http://localhost:5181

## Actualizar una máquina que ya tiene el repo

```bash
git pull
npm install
npm run dev
```

Repite `npm install` después de cada `git pull`: si cambiaron las dependencias, sin ese
paso `npm run dev` puede fallar (por ejemplo, con `concurrently` no se reconoce como comando).

## Levantar los proyectos

Todos los comandos se ejecutan desde la raíz.

```bash
npm run dev      # levanta los dos diseños a la vez
npm run dev:a    # solo el diseño A (puerto 5180)
npm run dev:b    # solo el diseño B (puerto 5181)
```

Con `npm run dev` la salida de cada servidor aparece con el prefijo `[A]` o `[B]`.
Para detenerlos: `Ctrl+C`.

## Si algo no levanta

- **Solo abre uno de los dos puertos**: actualiza el repo (`git pull` y `npm install`).
  Las versiones anteriores de `npm run dev` solo arrancaban el diseño A en Windows.
  Como alternativa, abre dos terminales y ejecuta `npm run dev:a` en una y
  `npm run dev:b` en la otra.
- **`Port 51xx is already in use`**: los puertos son fijos y otro programa (o una ejecución
  anterior) ya ocupa ese. Ciérralo, o cambia `port` en `diseno-a/vite.config.ts` o
  `diseno-b/vite.config.ts`.
- **La página no carga**: usa `http://localhost:...`, no `http://127.0.0.1:...`.

## Compilar

```bash
npm run build    # verifica tipos y genera diseno-a/dist y diseno-b/dist
```

## Estructura

```
diseno-a/     Diseño A: solo su disposición (src/App.tsx, src/app.css)
diseno-b/     Diseño B: solo su disposición (src/App.tsx, src/app.css)
shared/       Código común a ambos: encabezado y menú, formulario de petición,
              vista de respuesta, envío HTTP y estilos base
prototipo/    Imágenes de los prototipos de referencia
```

Un cambio en `shared/` se refleja en los dos diseños.

## Cómo funciona «Enviar»

- Mientras la URL tenga marcadores como `[HOST]`, se devuelve una respuesta simulada,
  marcada con la etiqueta «Datos de ejemplo».
- Con una URL real, la petición se envía con el método, headers y body indicados.
- Cada flujo del menú conserva su propia petición y su última respuesta mientras la página
  esté abierta (no se guarda al recargar).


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
