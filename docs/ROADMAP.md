# Estado, pendientes e ideas (CodeIDE)

Documento vivo. Cada punto dice si está **probado en el teléfono**, **probado solo en pruebas automáticas** o **sin probar**.

## Estado actual

| Parte | Estado |
|---|---|
| Terminal web (JavaScript y Python con `js` y `py`) | Probada en teléfono |
| Shell de Android (pestaña Shell) | Probada en teléfono |
| Linux con PRoot y Alpine (pestaña Linux) | Probada en teléfono (arranca, instala Python 3.14) |
| Depurador `debug archivo.py` | Pruebas automáticas (38). **Pendiente en teléfono** |
| Comando `run` | Pruebas automáticas (12). Sin APK todavía |
| Herramientas de IA (`ai-tools.js`), modo personal | Pruebas automáticas (17). Apagadas por defecto. Sin conectar a ninguna IA |
| Contrato con el editor (`INTEGRATION.md`) | Borrador. Falta verificar `proyectos/` en el editor |

## Pendiente, en orden

1. **Seguridad del repositorio (urgente):**
   - `uab.keystore` está en el repositorio público `uab-puente`. Quitarlo no basta: crear un keystore nuevo y revisar las apps ya firmadas.
   - Poner `codeide-terminal` y `uab-puente` en privado.
2. **Probar `debug` en el teléfono** con el programa del `None`.
3. **Probar `run` en el teléfono** (cuando salga la siguiente versión).
4. **Montar `proyectos/` dentro de Linux** (solo esa carpeta, sin `/data` ni otras apps).
5. **Probar `ffmpeg` en Linux** (`apk add ffmpeg`), y medir el espacio.
6. **Terminal única:** que todas las pestañas sean independientes entre sí (hoy Linux y la shell comparten el plugin nativo).
7. **Conectar una IA** a las herramientas, con aprobación para lo que pide permiso.
8. **Depurador en Linux** con `pdb`, como comando `debug` dentro de Alpine.
9. **Editor:** verificar que usa `proyectos/` y que `run` se conecta con su botón Ejecutar.

## Ideas guardadas para más adelante

- **Plantillas de proyecto (prioridad alta):** galería con inicios listos (web HTML/CSS/JS, script de Python, API pequeña, juego simple). Cada una trae su README y un botón de ejecutar. No necesita IA.
- **Explicar el error y proponer el arreglo:** aprovechar el depurador. El programador aprueba el cambio con un botón.
- **Crear proyecto desde una descripción en español:** la herramienta crea la carpeta con los archivos base. Necesita IA.
- **Revisor de proyecto antes de ejecutar:** variables sin usar, funciones que nunca se llaman, bucles sin salida, claves escritas en el código.
- **Generador de pruebas básicas** para cada función, pensado para principiantes.
- **Historial de versiones sencillo** (copias en `proyectos/.historial/`), sin necesidad de Git.
- **Modo principiante:** explicaciones más simples y menos opciones visibles. (Pendiente aclarar qué quieres decir con la edad: ¿un modo para niños, o explicaciones según el nivel?)

## Decisiones que siguen abiertas
- ¿Qué IA conectar, y dónde corre el puente (dentro de la app o en un servicio como Cloudflare Workers)?
- ¿Linux puede leer y escribir en `proyectos/`? (recomendación: sí, solo esa carpeta)
- ¿Qué licencias tienen las extensiones que traes del otro programa? Revisar antes de publicar en Google Play.
- Herramientas de video: falta revisar la herramienta de video del editor para decidir qué sirve.

## Cuidado
- Las herramientas de IA para uso personal **no deben activarse** en la versión para usuarios (`aiTools` debe quedar en `off`).
- Ningún archivo de firma, contraseña o clave se sube al repositorio.
