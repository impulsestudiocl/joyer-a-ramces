# Relojería y Joyería Elegant · sitio web

Sitio estático aparte (no comparte nada con Orión Joyería salvo las tipografías y la base del visor 3D).
Se abre directo: `elegant/index.html`. Sin dependencias ni paso de compilación para la página.

- `assets/elegant.css`, `assets/elegant.js`: estilos y comportamiento. La vitrina se arma desde el arreglo `PRODUCTOS` de `elegant.js`.
- `assets/img/`: fotos de la tienda tomadas del Instagram @relojeriaelegant.cl (recortadas a WebP) y dos renders del reloj.
- `assets/3d/reloj.glb`: reloj dorado modelado en Blender (205 KB, Meshopt). Las agujas son nodos aparte
  (`AgujaHora`, `AgujaMinuto`, `Segundero`) y la página las mueve con la hora de Santiago.
- `assets/visor3d.js`: visor three.js r187 empaquetado desde `fuentes/visor3d.src.js`
  (`npm i three@0.187.0 esbuild && npx esbuild visor3d.src.js --bundle --format=esm --minify --outfile=../assets/visor3d.js`).

## Reloj 3D
`fuentes/reloj.py` crea el modelo con bpy (Blender 5.3) y exporta el GLB; `fuentes/render.py` hace los renders con Cycles.

    pip install bpy
    python3 -c "import sys; sys.argv=['x','--','salida/reloj']; exec(open('fuentes/reloj.py').read())"
    npx @gltf-transform/cli meshopt salida/reloj.glb assets/3d/reloj.glb

## Datos de la tienda (desde su Instagram, diciembre 2026)
Av. 5 de Abril 33, local 1901, Maipú · WhatsApp +56 9 4848 2156 · 10:00 a 18:00 · desde 1980.
Precios: solo los visibles en sus publicaciones; el resto dice «Consultar precio».
