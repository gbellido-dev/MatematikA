# MatematikA

Juegos de matemáticas en español para **Infantil** y **1.º de Primaria**. Se puede explorar por curso o buscar por tema. La web sirve sus recursos desde el propio contenedor y guarda el progreso en el navegador.

| Curso | Qué incluye |
| --- | --- |
| Infantil | 18 juegos y dos pruebas. Rondas de tres preguntas para contar, repartir, comparar, agrupar por color, reconocer formas y crear patrones. Las instrucciones se pueden escuchar cuando el navegador ofrece lectura en voz alta. |
| 1.º de Primaria | 58 juegos y seis pruebas. Números, cálculo, geometría, fracciones, medidas, patrones y datos. Incluye entrenamiento de sumas y restas por número. |

Los dos cursos tienen un reto diario de tres preguntas y sugerencias de repaso según las respuestas recientes.

## Instalar con Docker

En el equipo que alojará la web, abre una terminal en la carpeta del repositorio. Con Docker y Docker Compose disponibles, ejecuta:

```bash
docker compose up -d --build
docker compose ps
```

Cuando el servicio aparezca como `healthy`, abre `http://localhost:3000` desde el propio equipo o utiliza su dirección de red y el puerto `3000` desde otro dispositivo.

### Si el puerto 3000 está ocupado

Añade o ajusta esta variable en el archivo `.env`, al lado de `compose.yaml`:

```dotenv
MATEMATIKA_PORT=3001
```

Vuelve a ejecutar `docker compose up -d --build` y abre la web en el puerto `3001`. En el mapeo `"${MATEMATIKA_PORT:-3000}:3000"`, la izquierda corresponde al puerto del equipo y el `3000` de la derecha corresponde al puerto interno del contenedor.

### Actualizar una instalación

Desde la rama `main`, descarga los cambios y reconstruye el servicio:

```bash
git pull --ff-only
docker compose up -d --build
```

Mantén el mismo puerto y la misma dirección al abrir la web para seguir viendo el progreso guardado en ese navegador.

## Desarrollo

Con Node.js 20 o posterior, ejecuta las pruebas y arranca el servidor:

```bash
npm test
npm start
```

El servidor usa el puerto `3000` por defecto. Puedes elegir otro con `PORT=3001 npm start`. Las pruebas comprueban los generadores de ejercicios, las respuestas aceptadas, la composición de las pruebas de repaso y el reto diario.
