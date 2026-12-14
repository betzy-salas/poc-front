# POC - Nuevo Core Cuentas (front)

Dos prototipos de front para armar y enviar peticiones a los flujos del core de cuentas
(Apertura, Transferencia, Cargo, Abono, Consulta de Saldos y Consulta de Movimientos).

| Diseño | Carpeta | URL | Descripción |
|---|---|---|---|
| A | `diseno-a` | http://localhost:5180 | Petición y respuesta lado a lado |
| B | `diseno-b` | http://localhost:5181 | Dos pasos: 1 Petición → 2 Respuesta |

Stack: React + Vite + TypeScript.

## Requisitos

- Node.js 20 o superior
- npm

## Instalación

Desde la raíz del repositorio (una sola vez; instala las dependencias de ambos proyectos):

```bash
npm install
```

## Levantar los proyectos

Todos los comandos se ejecutan desde la raíz.

```bash
npm run dev      # levanta los dos diseños a la vez
npm run dev:a    # solo el diseño A (puerto 5180)
npm run dev:b    # solo el diseño B (puerto 5181)
```

Para detenerlos: `Ctrl+C`.

Los puertos son fijos: si alguno está ocupado, el servidor no arranca y muestra
`Port 51xx is already in use`. Para cambiarlo, edita `port` en `diseno-a/vite.config.ts`
o `diseno-b/vite.config.ts`.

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
- Con una URL real, la petición se hace desde el navegador con el método, headers y body
  indicados. El servicio debe permitir CORS desde `http://localhost:5180` y
  `http://localhost:5181`; de lo contrario el navegador bloqueará la llamada.
- Cada flujo del menú conserva su propia petición y su última respuesta mientras la página
  esté abierta (no se guarda al recargar).
