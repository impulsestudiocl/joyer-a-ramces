# Cobro con Webpay Plus

`servidor.mjs` sirve el sitio y conecta el carro con Webpay Plus de Transbank (API REST v1.2). No tiene dependencias: basta Node 18 o superior.

    node servidor/servidor.mjs                 # http://localhost:8080, ambiente de integración (pruebas)

## Pruebas (integración)
Usa las credenciales públicas de prueba de Transbank (código 597055555532). En el formulario de Webpay:
- Tarjeta de crédito aprobada: 4051 8856 0044 6623, CVV 123, cualquier fecha futura.
- Autenticación: RUT 11.111.111-1, clave 123.
(Datos de prueba publicados en transbankdevelopers.cl; revisa ahí si cambian.)

## Producción
1. La tienda contrata Webpay Plus en transbank.cl y recibe su código de comercio.
2. Hace el proceso de validación de Transbank (pago de prueba en integración y envío de evidencias).
3. Transbank entrega la llave secreta (API Key). Se configura así:

       TBK_ENV=produccion TBK_COMMERCE_CODE=5970xxxxxxxx TBK_API_KEY=xxxxxxxx \
       PUBLIC_URL=https://www.su-dominio.cl node servidor/servidor.mjs

El sitio necesita HTTPS y un hosting que ejecute Node (Render, Railway, Fly.io, un VPS, etc.). GitHub Pages no sirve para el cobro porque solo publica archivos estáticos: ahí el carro muestra el aviso y ofrece enviar el pedido por WhatsApp.

## Qué hace
- `POST /api/webpay/crear`: valida cada reloj y su precio contra `assets/catalogo.json` (los sin precio no se venden en línea), crea la transacción y guarda el pedido en `servidor/pedidos.json`.
- `GET|POST /api/webpay/retorno`: confirma (commit) la transacción, verifica monto y orden, y redirige a `pago.html` con el comprobante (orden, monto, autorización, fecha, tipo de pago, cuotas, últimos 4 dígitos). Maneja también pago anulado y tiempo agotado.
- Los pedidos pagados quedan en `pedidos.json` con los datos del cliente para coordinar el retiro o despacho.
