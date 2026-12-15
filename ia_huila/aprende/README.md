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
