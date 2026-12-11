# Estado, pendientes e ideas (CodeIDE)

Documento vivo. Cada punto dice si está **probado en el teléfono**, **probado solo en pruebas automáticas** o **sin probar**.

## Estado actual

| Parte | Estado |
|---|---|
| Terminal web (`js`, `py`) | Probada en teléfono |
| Shell de Android (pestaña Shell) | Probada en teléfono |
| Linux con PRoot y Alpine (pestaña Linux) | Probada en teléfono (arranca, instala Python 3.14) |
| Depurador `debug archivo.py` | Pruebas automáticas (38). **Pendiente en teléfono** |
| Comando `run` | Pruebas automáticas (12). Sin APK todavía |
| Herramientas de IA (`ai-tools.js`), modo personal | Pruebas automáticas (17). Apagadas por defecto. Sin conectar a ninguna IA |
| Comando `limita` (tiempo y memoria en Linux) | Pruebas automáticas (7). **No instalado en Linux todavía** |
| Enrutador de comandos (`router.js`) | Pruebas automáticas (19). Sin conectar a la terminal todavía |
| Contrato con el editor (`INTEGRATION.md`) | Borrador |

## Decisiones tomadas
- **Carpeta compartida:** `proyectos/` es la única carpeta de trabajo. **Linux solo verá `proyectos/`**, ninguna otra carpeta (confirmado por el usuario).
- **Dos Pythons:** si el usuario escribe `python` y hay dos disponibles (Python web y Python Linux), la terminal pregunta cuál usar. Puede recordar la elección (`siempre`) y cambiarla con `ajustes`. Si solo hay uno, se usa y se indica.
- **Una sola terminal para el usuario:** un enrutador decide a qué motor va cada comando. El usuario no ve el cambio de motor, salvo cuando hay que elegir.
- **Herramientas de IA:** solo para uso personal, apagadas por defecto. La versión para usuarios no las activa.

## Pendiente, en orden
1. **Seguridad del repositorio (urgente):** `uab.keystore` está en el repositorio público `uab-puente`. Quitarlo no basta: crear un keystore nuevo y revisar las apps ya firmadas. Poner `codeide-terminal` y `uab-puente` en privado.
2. **Probar `debug` en el teléfono** con el programa del `None`.
3. **Montar `proyectos/` dentro de Linux** (solo esa carpeta). Pendiente el código Java que lo hace.
4. **Instalar `limita` dentro de Linux** al instalarlo la app (mismo paso que el montaje).
5. **Conectar el enrutador** a la terminal, con sus pruebas, y después probarlo en el teléfono.
6. **Probar `ffmpeg`** en Linux (`limita -t 300 apk add ffmpeg`), y medir el espacio.
7. **Conectar una IA** a las herramientas, con aprobación para lo que pide permiso.
8. **Depurador en Linux** con `pdb`, como comando `debug` dentro de Alpine.
9. **Editor:** verificar que usa `proyectos/` y que `run` se conecta con su botón Ejecutar.

## Ideas guardadas para más adelante
- **Plantillas de proyecto (prioridad alta):** galería de inicios (web, script de Python, API pequeña, juego simple). No necesita IA.
- **Explicar el error y proponer el arreglo:** aprovechar el depurador; el programador aprueba el cambio.
- **Crear proyecto desde una descripción en español:** necesita IA.
- **Revisor de proyecto antes de ejecutar:** variables sin usar, funciones sin llamar, bucles sin salida, claves escritas en el código.
- **Generador de pruebas básicas** para principiantes.
- **Historial de versiones sencillo** (`proyectos/.historial/`), sin Git.
- **Modo principiante:** pendiente aclarar qué quiere decir el usuario con «edad» (¿modo para niños, o explicaciones según el nivel?).

## Decisiones abiertas
- ¿Qué IA conectar, y dónde corre el puente (dentro de la app o en Cloudflare Workers u otro servicio)?
- Licencias de las extensiones que vienen de otro programa: revisar antes de publicar en Google Play.
- Herramienta de video del editor: pendiente revisar el archivo.

## Cuidado
- `aiTools` debe quedar en `off` en la versión para usuarios.
- Ninguna clave, contraseña o archivo de firma se sube al repositorio ni se pega en el chat.
