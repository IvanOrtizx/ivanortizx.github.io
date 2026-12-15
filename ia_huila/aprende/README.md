# Lista de espera · Series con IA

Página: https://camott.com/ia_huila/aprende/

Cada persona que se anota queda en una hoja de Google, con un botón para escribirle por WhatsApp con el mensaje ya armado.

## Conectar la hoja (una sola vez, unos 5 minutos)

1. Crea una hoja de Google nueva: "iaHuila - Lista Series con IA".
2. Extensiones > Apps Script. Borra lo que haya, pega `apps-script/Code.gs` y guarda.
3. Escoge la función `setup` y dale Ejecutar. Acepta los permisos.
4. Implementar > Nueva implementación > Aplicación web.
   - Ejecutar como: Yo
   - Quién tiene acceso: Cualquier persona
5. Copia la URL que termina en `/exec` y pégala en `index.html`, en la línea `const API = '';`.

Mientras `API` esté vacío, el formulario abre WhatsApp con los datos de la persona ya escritos, así no se pierde nadie.

## El viernes

En la columna "Enviar por WhatsApp" de la hoja, toca "Abrir chat" en cada fila: se abre el chat con el enlace de la formación ya escrito. Después cambia el estado a "Formación enviada".

## Curso completo con acceso por código

Página: https://camott.com/ia_huila/curso-completo/

El contenido del curso está cifrado: en GitHub no se puede leer. Solo se abre cuando la persona escribe su WhatsApp y su código, y la hoja confirma que su acceso está activo.

- La clave del curso NO está en GitHub. Pégala en `COURSE_KEY` dentro de Apps Script y vuelve a implementar (Implementar > Gestionar implementaciones > Editar > Nueva versión).
- Pega la misma URL `/exec` en `ia_huila/curso-completo/index.html`, en la línea `const API = '';`.

**Dar acceso:** en la hoja, menú iaHuila > Dar acceso a un comprador. Escribes nombre y WhatsApp con indicativo, y se crea su código. Toca "Enviar acceso" en su fila: se abre su WhatsApp con el enlace y el código ya escritos.

**Quitar acceso:** desmarca la casilla "Activo". La próxima vez que entre, ya no puede.

Las columnas "Último ingreso" e "Ingresos" muestran quién entra y cuántas veces. Si alguien tiene muchísimos ingresos, puede estar compartiendo su código.

Las imágenes y los videos de las carpetas `img` y `vid` sí son públicos. Lo protegido es el contenido: los prompts, las explicaciones y las guías.
