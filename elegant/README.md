# Relojería y Joyería Elegant · sitio web

Sitio estático aparte (no comparte nada con Orión Joyería salvo las tipografías y la base del visor 3D).
Se abre directo: `elegant/index.html`. Sin dependencias ni paso de compilación para la página.

- `assets/elegant.css`, `assets/elegant.js`: estilos y comportamiento. La vitrina se arma desde el arreglo `PRODUCTOS` de `elegant.js`.
- `assets/escena.js`: motor de scroll (como el de Orión): `data-drift`, `data-speed`, `data-scrub` (`--p`), `data-palabras` y revelados `.visto`.
- `assets/img/`: fotos de la tienda tomadas del Instagram @relojeriaelegant.cl (WebP) y `img/3d/`: renders Cycles de cada reloj (pósters y miniaturas).
- `assets/3d/*.glb`: cinco relojes modelados en Blender (festina-clasico, festina-burdeo, seiko-azul, casio-mujer, curren-cuadrado), Meshopt.
  Las agujas son nodos aparte (`AgujaHora`, `AgujaMinuto`, `Segundero`) en pose 10:09:35 y la página las mueve con la hora de Santiago.
- `assets/visor3d.js`: visor three.js r187 empaquetado desde `fuentes/visor3d.src.js`
  (`npm i three@0.187.0 esbuild && npx esbuild visor3d.src.js --bundle --format=esm --minify --outfile=../assets/visor3d.js`).

## Relojes 3D
`fuentes/relojes.py` crea los cinco modelos con bpy (Blender 5.3) y exporta los GLB; `fuentes/render.py` hace los renders con Cycles.

    pip install bpy
    python3 fuentes/relojes.py salida            # o: python3 fuentes/relojes.py salida seiko-azul
    npx @gltf-transform/cli@4 meshopt salida/seiko-azul-web.glb assets/3d/seiko-azul.glb

## Recorrido
Telón ELEGANT, portada con reloj 3D y esfera que marca la hora, cinta de marcas, reloj protagonista que gira con el scroll
(en celular, versión compacta que gira sola), vitrina con filtros, Estudio 3D (cinco relojes, luces, giro, pantalla completa),
joyería, servicio técnico con frase que se ilumina al leer, historia y visítanos con mapa que carga al tocarlo.

## Datos de la tienda (desde su Instagram, diciembre 2026)
Av. 5 de Abril 33, local 1901, Maipú · WhatsApp +56 9 4848 2156 · 10:00 a 18:00 · desde 1980.
Precios: solo los visibles en sus publicaciones; el resto dice «Consultar precio».
