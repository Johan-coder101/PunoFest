# PunoFest

Guía cultural de Puno para consultar festividades, organizar una visita y estimar el costo de las actividades guardadas. Proyecto de Interacción Humano-Computadora de la Universidad Nacional del Altiplano de Puno.

![Inicio de PunoFest](docs/web.png)

## Probar la aplicación

Con Node.js 24 instalado, abre la carpeta del proyecto en una terminal.

```sh
npm ci
npm run build
npm start
```

Abre [PunoFest local](http://localhost:4174) y elige **Continuar sin cuenta** o registra una cuenta local de prueba. En Windows también puedes ejecutar INICIAR.cmd. La agenda, los precios y las imágenes son ilustrativos.

## Recorrido recomendado

1. Selecciona el idioma y adapta el tamaño de letra.
2. Abre Eventos y elige Paseo en bote.
3. Guarda la actividad y revisa el presupuesto en Mi plan.
4. Consulta Perfil para probar el modo simple o cambiar de tema.

<img src="docs/inicio.png" width="29%" alt="Inicio claro"> <img src="docs/oscuro.png" width="29%" alt="Tema oscuro"> <img src="docs/simple.png" width="29%" alt="Modo simple">

## Arquitectura

- React y CSS para la interfaz adaptable. Esbuild genera la web en www.
- Node.js y SQLite para las cuentas y el catálogo local. El navegador conserva preferencias e itinerarios.
- Capacitor para el proyecto Android. Ejecuta npm run build y npx cap sync android antes de abrir Android Studio con npx cap open android. El acceso móvil conectado al servidor sigue pendiente.
- El asistente Killa responde a consultas básicas del catálogo con reglas locales.

## Configuración de desarrollo

Copia config.ejemplo como .env y completa solo las opciones que necesites. Mantén el archivo en tu equipo. CONFIGURAR.cmd reemplaza la configuración si se confirma. Para probar los roles añade después DEMO_PASSWORD con una clave local de prueba de al menos ocho caracteres y reinicia el servidor. Se crearán las cuentas admin@demo.pe, proveedor@demo.pe y usuario@demo.pe si no existen. La clave inicial no se actualiza en cuentas ya creadas.

Google requiere un ID de cliente web en GOOGLE_CLIENT_ID. El correo usa SMTP_HOST, SMTP_USER y SMTP_PASSWORD mediante TLS en el puerto 465. Sin SMTP, el código de recuperación se muestra en la consola local. Usa únicamente datos de ensayo.

## Pruebas y alcance

Con el servidor detenido, ejecuta node verificar.mjs para probar la recuperación de contraseña en una base temporal. Esta versión se ejecuta en la computadora local. Subir el código a GitHub no despliega el servidor. Antes del uso público se requiere revisar permisos, sesiones, recuperación, datos turísticos e integraciones externas.
