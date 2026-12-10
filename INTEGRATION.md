# Contrato de integración: Terminal ↔ Editor (CodeIDE)

Estado: **borrador**. Lo confirma el editor antes de publicar. Nada de esto está verificado en el editor todavía.

## Carpeta compartida
- Nombre: **`proyectos/`**, dentro del almacenamiento privado de la app (nunca en carpetas públicas del teléfono).
- Cada proyecto es una subcarpeta: `proyectos/<nombre-del-proyecto>/`.
- La terminal solo lee y escribe dentro de `proyectos/`. Si un nombre intenta salir de esa carpeta (`..`), se rechaza.

## Lo que el editor entrega a la terminal
| Campo | Ejemplo | Obligatorio |
|---|---|---|
| `project` | `mi-web` | sí (nombre de la carpeta dentro de `proyectos/`) |
| `main` | `index.html`, `main.py`, `app.js` | no; si falta, la terminal usa el primero que encuentre |

## Lo que la terminal devuelve al editor
- Salida estándar y errores, con el número de línea cuando se conoce.
- Estado: `ok`, `error`, `timeout` (límite de tiempo) o `stopped` (detenido por el usuario).

## Comando `run` (pestaña Terminal)
- `run` sin argumentos: ejecuta el archivo principal del directorio actual.
- `run <archivo>`: ejecuta ese archivo.
- Según la extensión: `.py` → Python (Pyodide), `.js` → JavaScript, `.html` → se indica que se abriría en vista previa (aún no implementado en la terminal).

## Lo que aún no está decidido
- Cómo el editor pasa `project` a la terminal (llamada directa de JavaScript, o un mensaje entre ambos).
- Si el editor guarda sus proyectos en `proyectos/` (**por verificar en el código del editor**).
- Si la pestaña Linux recibirá la carpeta (decisión de seguridad aparte).
