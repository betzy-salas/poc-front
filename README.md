# POC - Nuevo Core Cuentas (front)

Front para armar y enviar peticiones a los flujos del core de cuentas
(Apertura, Transferencia, Cargo, Abono, Consulta de Saldos y Consulta de Movimientos).
La petición y la respuesta se muestran lado a lado, y cada petición enviada queda en un
historial que se puede consultar desde el menú.

Stack: React + Vite + TypeScript, con un backend Quarkus que reenvía las peticiones.

## Requisitos

- Node.js 20 o superior (incluye npm)
- JDK 17 o superior
- Apache Maven (o usar el Maven integrado del IDE)
- Git

Los comandos son los mismos en macOS, Linux y Windows.

## Primera vez en una máquina

```bash
git clone https://github.com/betzy-salas/poc-front.git
cd poc-front
npm install
npm run dev
```

En otra terminal, levanta también el backend:

```bash
cd poc-front/backend
mvn quarkus:dev
```

La aplicación queda en http://localhost:5180 y el backend en http://localhost:8080.
Para detenerlos: `Ctrl+C` en cada terminal.

## Actualizar una máquina que ya tiene el repo

```bash
git pull
npm install
npm run dev
```

Repite `npm install` después de cada `git pull`, por si cambiaron las dependencias.
El backend (`mvn quarkus:dev`) se levanta aparte, como se indica arriba.

## Si algo no levanta

- **`Port 5180 is already in use`**: el puerto es fijo y otro programa (o una ejecución
  anterior) ya lo ocupa. Ciérralo, o cambia `port` en `diseno-a/vite.config.ts`.
- **La página no carga**: usa `http://localhost:5180`, no `http://127.0.0.1:5180`.
- **El backend no inicia o `mvn` no se reconoce**: instala Maven o usa el Maven integrado
  del IDE (panel lateral *Maven* → `Plugins` → `quarkus` → `quarkus:dev`).
- **«Enviar» no conecta con el servicio**: confirma que el backend esté corriendo en el
  puerto 8080 y que el host de la URL esté en `demo.allowed-hosts`
  (`backend/src/main/resources/application.properties`).

## Compilar

```bash
npm run build    # verifica tipos y genera diseno-a/dist
```

## Estructura

```
diseno-a/     La aplicación: disposición de la pantalla (src/App.tsx, src/app.css)
shared/       Encabezado y menú, formulario de petición, vista de respuesta,
              envío HTTP, consulta del historial y estilos base
backend/      Backend Quarkus que reenvía las peticiones, valida TLS y guarda el historial
prototipo/    Imágenes de los prototipos de referencia
```

## Cómo funciona «Enviar»

- Si la URL está vacía o todavía tiene marcadores como `[HOST]`, la petición no se envía y
  el panel de respuesta indica qué falta.
- Con una URL real, la petición se envía al backend (`backend/`), que la reenvía con el
  método, headers y body indicados.
- Los headers se escriben en un solo campo, como un objeto JSON
  (`{ "Content-Type": "application/json", "request-id": "123" }`). Si el JSON no es válido,
  el campo lo indica y la petición no se envía.
- Cada flujo del menú conserva su propia petición y su última respuesta mientras la página
  esté abierta (no se guarda al recargar).
- El título «Respuesta» y el recuadro del body cambian de color según el resultado:
  verde con 2xx, y magenta con fondo rosado con 4xx, 5xx o si no hay conexión.

## Historial

Cada petición que pasa por el backend se guarda en archivos, haya respondido el servicio o
no (sin conexión, host no permitido, etc.).

```
backend/historial/
  encabezado.jsonl      Una línea JSON por petición: id (UUID), fecha, hora, flujo,
                        usuario, resultado, método y URL. De aquí sale el listado.
  detalle/<UUID>.json   Petición y respuesta completas de esa petición.
```

- La opción **Historial** del menú muestra el listado, de la más reciente a la más antigua.
  **Ver detalle** abre la petición y la respuesta completas de esa fila.
- «Quién ejecutó» sale del campo **Usuario** del encabezado de la pantalla. El navegador lo
  recuerda; si está vacío, la petición se registra como «Sin identificar».
- **Borrar historial** elimina el archivo de encabezado y todos los detalles.
- La carpeta no se sube al repositorio: los detalles incluyen los headers tal cual se
  enviaron, también `Authorization`.
- La carpeta se crea donde se levanta el backend. Para usar otra ubicación, define
  `demo.history-dir` en `backend/src/main/resources/application.properties`.
- Endpoints: `GET /demo/history` (listado), `GET /demo/history/{id}` (detalle) y
  `DELETE /demo/history` (borrar todo).

## Backend

Las peticiones a servicios externos no salen directo del navegador: se envían a un backend
Quarkus (`backend/`) que las reenvía desde Java. Esto evita problemas de CORS y usa el
truststore de Java para validar certificados TLS corporativos.

```bash
cd backend
mvn quarkus:dev
```

El backend queda en http://localhost:8080. Debe estar corriendo junto con `npm run dev`
para que «Enviar» funcione con una URL real.

A tener en cuenta:

- Solo se permiten los hosts configurados en `demo.allowed-hosts`
  (`backend/src/main/resources/application.properties`).
- Solo se permiten los headers configurados en `SAFE_HEADERS`
  (`backend/src/main/java/.../DemoResource.java`).
- Si el host usa un certificado TLS corporativo, coloca el `.crt`/`.pem` correspondiente en
  `backend/src/main/resources/cert/` (no se sube al repositorio).
- Si el backend no está corriendo, el panel de respuesta mostrará un error de conexión.
- El backend solo existe en desarrollo; antes de un despliegue compartido, revisar
  autenticación/autorización, validación de destinos y límites de uso.