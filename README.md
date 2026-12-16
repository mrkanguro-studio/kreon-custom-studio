# KREON Custom Studio

Catálogo interactivo de polos sublimados y figuras de colección. La web funciona con HTML, CSS y JavaScript. El servidor usa Node.js y SQLite en la computadora de desarrollo. No hay paquetes de terceros que instalar.

## Inicio rápido

Para ver la portada y los editores sin instalar nada, abre `public/index.html` con Chrome o Edge. Para activar el panel, las cotizaciones y la base de datos, usa el servidor que se indica abajo.

Si ya tienes Node.js instalado, abre la carpeta KREON en Visual Studio Code y pulsa **F5**. Incluimos una configuración de inicio para abrir la tienda en el navegador. También puedes elegir una de las siguientes opciones.

## Cómo abrirlo en Windows y Visual Studio Code

1. Descomprime el proyecto en una carpeta de tu computadora, por ejemplo `Documentos\KREON`.
2. Instala [Node.js](https://nodejs.org/es) si aún no lo tienes. Usa la versión 24 LTS o una versión compatible a partir de 22.13.
3. En Visual Studio Code elige **Archivo → Abrir carpeta** y selecciona la carpeta que contiene `package.json`.
4. En **Terminal → Nueva terminal** ejecuta `npm start`. En Windows también puedes usar `npm.cmd start` o `node server/local.js`.
5. Abre [http://localhost:4173](http://localhost:4173). Para detener el servidor, vuelve a la terminal y presiona **Ctrl+C**.

También puedes abrir **INICIAR.bat** en Windows una vez instalado Node. La consola debe permanecer abierta mientras usas la web. Si el puerto está ocupado, puedes elegir otro con `node server/local.js --port 4180` y abrir [http://localhost:4180](http://localhost:4180).

Para probar formularios, administración, guardado de fotos y métricas usa el servidor incluido. Un servidor que solo muestra archivos HTML, como Live Server, no ejecuta la API del proyecto.

## Preparar el catálogo

En la parte inferior de la web encontrarás **Administración**. En la versión en línea está reservado a la cuenta propietaria. En local se habilita en tu computadora.

- En **Contacto**, ingresa el número con código de país. Para Perú, escribe 51 seguido de los nueve dígitos. Agrega un correo y los enlaces completos a tus perfiles de Instagram, Facebook y TikTok. Los campos vacíos mantienen esos enlaces ocultos. Mientras WhatsApp esté vacío, el botón verde ofrece el formulario.
- En **Productos**, crea, modifica o retira artículos. El botón de subir posición mueve el producto al primer lugar. Los primeros cuatro se ven en la portada de escritorio. Aplica un precio base en soles o usa 0 para mostrar «Consultar precio».
- En **Galería**, cambia las imágenes de referencia por trabajos reales. Las fotos se optimizan automáticamente. Usa un encuadre cuadrado para las miniaturas.
- En **Cotizaciones**, abre cada solicitud para ver la cantidad, talla o medida, referencias adjuntas y datos de contacto. Marca el estado y pulsa **Actualizar** para revisar entradas nuevas. Una eliminación borra la solicitud y sus adjuntos. La comunicación con el cliente se hace manualmente.
- En **Analítica**, consulta los totales de los últimos 30 días. Las pruebas propias también suman. Un mismo visitante puede generar varias vistas. El sitio respeta las preferencias Global Privacy Control y Do Not Track para los contadores.

Los cambios del panel prevalecen sobre el catálogo inicial. La copia local y la versión alojada tienen bases de datos separadas. Editar en la PC no actualiza el enlace en línea.

## Qué verá el cliente

El botón **Personaliza ahora** abre dos opciones.

- **Mi polo** permite elegir S, M, L, XL o XXL. Selecciona frente o espalda. Sube imágenes o añade texto, mueve cada capa con el dedo, el mouse o las teclas de dirección, y ajusta el giro, tamaño, color de texto y orden. Se admiten hasta seis capas por lado. **Guardar PNG** exporta el lado visible sin guías. **Agregar a mi lista** conserva las vistas de los lados trabajados con la talla elegida.
- **Mi figura 3D** abre un personaje base que se puede girar arrastrando o con el control de giro. La foto se puede proyectar sobre el rostro o la polera, o dejar como referencia. Prueba con una foto de frente, bien iluminada, con el rostro centrado. El editor muestra una aproximación visual. La escultura final y el archivo STL requieren modelado posterior.
- **Cotizar** permite revisar, cambiar cantidades y pedir una cotización. También se puede enviar una idea sin productos. El servidor devuelve un código al guardar la solicitud. No se cobra en línea ni se envían correos automáticos.

El editor abre JPG, PNG y WebP de hasta 10 MB por archivo y 42 megapíxeles. La lista se guarda en la sesión del navegador, sujeta al espacio disponible. La selección de favoritos se mantiene en el navegador. Los borradores editables solo permanecen mientras se conserve la página abierta. Guarda tu PNG antes de recargar.

Los adjuntos se comprimen para cotizar. Para producir una pieza conviene pedir los originales y confirmar detalles como resolución, tamaño de impresión y disponibilidad de materiales. Para pedidos grandes divide la solicitud en varios envíos. El servidor acepta hasta 25 entradas, 18 imágenes y 8 MB por solicitud.

## Qué editar en el código

| Archivo o carpeta | Contenido |
| --- | --- |
| `public/index.html` | Estructura, texto, historia, preguntas, títulos y SEO |
| `public/css/estilos.css` | Tipografía, paleta, animación, portada y adaptación a pantallas |
| `public/css/estudio.css` | Panel, editor, ventanas y formularios |
| `public/js/catalogo.js` | Productos y canales de contacto iniciales |
| `public/js/tienda.js` | Carrusel, búsqueda, condiciones, favoritos, lista, cotizaciones y galería |
| `public/js/estudio.js` | Herramientas de personalización y exportación |
| `public/js/figura.js` | Geometría, materiales, luces y proyección de la foto sobre la figura |
| `public/js/panel.js` | Administración de la tienda |
| `public/img/` | Logo, fotos optimizadas, plantillas y portadas |
| `public/fonts/` | Inter con su licencia SIL Open Font License |
| `server/` | API compartida, servicio de archivos y ejecución en Node.js |
| `drizzle/` | Estructura y migraciones de la base de datos |
| `tests/` | Pruebas automáticas. Se ejecutan con `npm test` |

Para cambiar la portada, sustituye las tres imágenes horizontales de proporción 3 a 2 llamadas `portada.webp`, `kyoto.webp` y `orbit.webp`, y sus versiones móviles terminadas en `-m.webp`. Los botones sobre las fotos enlazan a los productos por sus identificadores en la lista `slides` de `tienda.js`.

## Datos y publicación

Las imágenes de producto y del taller son composiciones ilustrativas generadas para KREON. La historia se inspira en los dos hermanos. Los precios, medidas y productos son propuestas editables. Antes de abrir al público, revisa los datos comerciales, el alcance de la personalización, materiales, precios, plazos, medios de pago, cobertura, condiciones de compra y política de privacidad.

El servidor de desarrollo escucha solo en la computadora local. Usa la carpeta `.datos` para la base SQLite y las fotos. Haz una copia de esa carpeta con el servidor detenido para respaldar tus datos. Mantenla privada y fuera de los archivos de publicación.

La copia alojada usa HTTPS, autenticación gestionada, una base SQL y almacenamiento privado de adjuntos. La comprobación de administración utiliza la identidad verificada por el alojamiento y la configuración privada ADMIN_EMAIL. El acceso de desarrollo es exclusivo para uso local. No expongas ese servidor a internet. Para otro proveedor, integra su autenticación de servidor y sus servicios de almacenamiento antes de abrir el acceso.

## Segunda etapa de ventas

La lista ya reúne artículos, variantes, cantidades e imágenes. Para habilitar ventas directas, crea pedidos con precios calculados por el servidor, controla existencias por talla y variante, confirma entregas e integra una pasarela con confirmación de pago. El registro de clientes y su historial de pedidos se añadirían en esa etapa.
